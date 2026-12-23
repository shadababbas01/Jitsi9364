import { AnyAction } from 'redux';

import { IStore } from '../app/types';
import {
    CONFERENCE_WILL_LEAVE,
    ENDPOINT_MESSAGE_RECEIVED,
    UPDATE_CONFERENCE_METADATA
} from '../base/conference/actionTypes';
import { MEDIA_TYPE } from '../base/media/constants';
import { raiseHand } from '../base/participants/actions';
import { getLocalParticipant } from '../base/participants/functions';
import MiddlewareRegistry from '../base/redux/MiddlewareRegistry';
import { TRACK_ADDED } from '../base/tracks/actionTypes';
import { replaceLocalTrack } from '../base/tracks/actions.any';
import { getLocalTracks } from '../base/tracks/functions.any';
import { hideNotification, showNotification } from '../notifications/actions';
import {
    NOTIFICATION_ICON,
    NOTIFICATION_TIMEOUT_TYPE,
    NOTIFICATION_TYPE
} from '../notifications/constants';
import { setCurrentNotificationUid } from '../talk-while-muted/actions';

import { setAllowedSpeakers } from './actions';
import {
    WEBINAR_AUDIO_NOTIFICATION_ID,
    WEBINAR_ENDPOINT_MESSAGE,
    WEBINAR_GRANT_CONFIRM_TIMEOUT_MS
} from './constants';
import {
    getSharedAllowedSpeakers,
    isLocalWebinarSpeaker,
    isLocalWebinarSpeakerAuthorized,
    isWorkshopMediaRestricted,
    isWorkshopVisitor,
    isWorkshopWebinarEnabled
} from './functions';
import logger from './logger';

/**
 * Drops a microphone grant learned from an endpoint message when the conference metadata has not confirmed it
 * in time, so a grant message delayed past a revoke cannot leave a stale microphone control behind.
 */
let _grantConfirmTimeout: ReturnType<typeof setTimeout> | undefined;

/**
 * Cancels the pending grant confirmation, if any.
 *
 * @returns {void}
 */
function _cancelGrantConfirmation(): void {
    if (_grantConfirmTimeout) {
        clearTimeout(_grantConfirmTimeout);
        _grantConfirmTimeout = undefined;
    }
}

/**
 * Checks whether two participant id lists contain the same members.
 *
 * @param {string[]} a - The first list.
 * @param {string[]} b - The second list.
 * @returns {boolean}
 */
function _sameIds(a: string[], b: string[]): boolean {
    return a.length === b.length && a.every(id => b.includes(id));
}

/**
 * Whether the local webinar viewer may currently use temporary microphone access.
 *
 * @param {Function} getState - The redux getState function.
 * @returns {boolean}
 */
function _isLocalViewerSpeaker(getState: IStore['getState']): boolean {
    const state = getState();

    return isWorkshopVisitor(state) && isLocalWebinarSpeaker(state);
}

/**
 * Disposes the local audio track so a viewer whose access was revoked stops publishing at once.
 *
 * @param {Function} dispatch - The redux dispatch function.
 * @param {Function} getState - The redux getState function.
 * @returns {void}
 */
function _dropLocalAudio(dispatch: IStore['dispatch'], getState: IStore['getState']): void {
    const audioTrack = getLocalTracks(getState()['features/base/tracks'])
        .find(track => track.mediaType === MEDIA_TYPE.AUDIO);

    if (audioTrack?.jitsiTrack) {
        dispatch(replaceLocalTrack(audioTrack.jitsiTrack, null))
            .catch((error: unknown) => logger.warn('webinar: failed to drop the local audio track', error));
    }
}

/**
 * Dismisses a pending "talking while muted" prompt, which no longer applies once the microphone is gone.
 *
 * @param {Function} dispatch - The redux dispatch function.
 * @param {Function} getState - The redux getState function.
 * @returns {void}
 */
function _hideTalkWhileMuted(dispatch: IStore['dispatch'], getState: IStore['getState']): void {
    const { currentNotificationUid } = getState()['features/talk-while-muted'];

    if (currentNotificationUid) {
        dispatch(hideNotification(currentNotificationUid));
        dispatch(setCurrentNotificationUid());
    }
}

/**
 * Brings the viewer's state in line with a change of their microphone access: notify once, and on a revoke
 * stop publishing, lower the hand and dismiss the talk-while-muted prompt.
 *
 * @param {Function} dispatch - The redux dispatch function.
 * @param {Function} getState - The redux getState function.
 * @param {boolean} wasSpeaker - Whether the viewer had access before the action.
 * @returns {void}
 */
function _onLocalAccessChanged(dispatch: IStore['dispatch'], getState: IStore['getState'], wasSpeaker: boolean) {
    const isSpeaker = _isLocalViewerSpeaker(getState);

    if (wasSpeaker === isSpeaker) {
        return;
    }

    if (!isSpeaker) {
        _cancelGrantConfirmation();
        _dropLocalAudio(dispatch, getState);
        dispatch(raiseHand(false));
        _hideTalkWhileMuted(dispatch, getState);
    }

    dispatch(showNotification({
        appearance: isSpeaker ? NOTIFICATION_TYPE.SUCCESS : NOTIFICATION_TYPE.WARNING,
        descriptionKey: isSpeaker ? 'webinar.notify.micEnabledDescription' : 'webinar.notify.micRemovedDescription',
        icon: NOTIFICATION_ICON.PARTICIPANT,
        titleKey: isSpeaker ? 'webinar.notify.micEnabledTitle' : 'webinar.notify.micRemovedTitle',
        uid: WEBINAR_AUDIO_NOTIFICATION_ID
    }, NOTIFICATION_TIMEOUT_TYPE.SHORT));
}

/**
 * Starts the wait for the conference metadata to confirm a grant learned from an endpoint message.
 *
 * @param {Function} dispatch - The redux dispatch function.
 * @param {Function} getState - The redux getState function.
 * @param {string} localId - The local participant id.
 * @returns {void}
 */
function _awaitGrantConfirmation(dispatch: IStore['dispatch'], getState: IStore['getState'], localId: string) {
    _cancelGrantConfirmation();
    _grantConfirmTimeout = setTimeout(() => {
        _grantConfirmTimeout = undefined;

        const state = getState();

        if (getLocalParticipant(state)?.id !== localId || getSharedAllowedSpeakers(state).includes(localId)) {
            return;
        }

        logger.info('webinar: microphone grant not confirmed by the conference metadata, dropping it');

        const wasSpeaker = _isLocalViewerSpeaker(getState);

        dispatch(setAllowedSpeakers(state['features/webinar'].allowedSpeakers.filter(id => id !== localId)));
        _onLocalAccessChanged(dispatch, getState, wasSpeaker);
    }, WEBINAR_GRANT_CONFIRM_TIMEOUT_MS);
}

/**
 * Handles the presenter's fast-path endpoint message granting or revoking the local viewer's microphone.
 *
 * @param {Object} store - The redux store.
 * @param {Object} action - The ENDPOINT_MESSAGE_RECEIVED action.
 * @returns {void}
 */
function _onEndpointMessage({ dispatch, getState }: IStore, action: AnyAction) {
    const { data, participant } = action;
    const state = getState();
    const localId = getLocalParticipant(state)?.id;

    if (!isWorkshopWebinarEnabled(state) || !localId || (data.participantId && data.participantId !== localId)) {
        return;
    }

    // Only a moderator may change microphone access. The publish gate reads the metadata in any case.
    if (!participant?.isModerator?.()) {
        logger.warn('webinar: ignoring a microphone access message from a non-moderator');

        return;
    }

    const current = state['features/webinar'].allowedSpeakers;
    const wasSpeaker = _isLocalViewerSpeaker(getState);

    if (data.allow) {
        if (!current.includes(localId)) {
            dispatch(setAllowedSpeakers([ ...current, localId ]));
        }
        if (!getSharedAllowedSpeakers(state).includes(localId)) {
            _awaitGrantConfirmation(dispatch, getState, localId);
        }
    } else {
        if (current.includes(localId)) {
            dispatch(setAllowedSpeakers(current.filter(id => id !== localId)));
        }

        // Stop at once rather than waiting for the metadata, which may still list the grant for a moment.
        _dropLocalAudio(dispatch, getState);
    }

    _onLocalAccessChanged(dispatch, getState, wasSpeaker);
}

/**
 * Keeps the local list of allowed speakers in step with the shared metadata, the source of truth.
 *
 * @param {Function} dispatch - The redux dispatch function.
 * @param {Function} getState - The redux getState function.
 * @param {string[]} prevShared - The shared allowed speakers before the metadata update.
 * @returns {void}
 */
function _syncAllowedSpeakers(dispatch: IStore['dispatch'], getState: IStore['getState'], prevShared: string[]) {
    const sharedAllowed = getSharedAllowedSpeakers(getState);
    const removed = prevShared.filter(id => !sharedAllowed.includes(id));
    const added = sharedAllowed.filter(id => !prevShared.includes(id));

    if (!removed.length && !added.length) {
        return;
    }

    const current = getState()['features/webinar'].allowedSpeakers;
    const nextAllowed = Array.from(new Set([ ...current.filter(id => !removed.includes(id)), ...added ]));

    if (!_sameIds(current, nextAllowed)) {
        dispatch(setAllowedSpeakers(nextAllowed));
    }

    const localId = getLocalParticipant(getState)?.id;

    if (localId && added.includes(localId)) {
        _cancelGrantConfirmation();
    }
}

/**
 * Keeps local media a webinar viewer must not publish from lingering: any camera or screen track, and a
 * microphone track the metadata does not authorize, e.g. one whose permission prompt outlived a revoke.
 *
 * @param {Function} dispatch - The redux dispatch function.
 * @param {Function} getState - The redux getState function.
 * @param {Object} track - The added track.
 * @returns {void}
 */
function _disposeRestrictedTrack(dispatch: IStore['dispatch'], getState: IStore['getState'], track: AnyAction['track']) {
    const state = getState();

    if (!track?.local || !track.jitsiTrack || !isWorkshopMediaRestricted(state)
            || state['features/breakout-rooms']?.roomSwitching) {
        return;
    }

    if (track.mediaType === MEDIA_TYPE.AUDIO && isLocalWebinarSpeakerAuthorized(state)) {
        return;
    }

    logger.info(`webinar: disposing a local ${track.mediaType} track the viewer may not publish`);
    dispatch(replaceLocalTrack(track.jitsiTrack, null))
        .catch((error: unknown) => logger.warn('webinar: failed to dispose a restricted track', error));
}

MiddlewareRegistry.register((store: IStore) => next => action => {
    const { dispatch, getState } = store;

    switch (action.type) {
    case CONFERENCE_WILL_LEAVE:
        _cancelGrantConfirmation();
        break;

    case ENDPOINT_MESSAGE_RECEIVED: {
        const result = next(action);

        if (action.data?.name === WEBINAR_ENDPOINT_MESSAGE) {
            _onEndpointMessage(store, action);
        }

        return result;
    }

    case TRACK_ADDED: {
        const result = next(action);

        _disposeRestrictedTrack(dispatch, getState, action.track);

        return result;
    }

    case UPDATE_CONFERENCE_METADATA: {
        const prevShared = getSharedAllowedSpeakers(getState);
        const wasSpeaker = _isLocalViewerSpeaker(getState);
        const result = next(action);

        if (!isWorkshopWebinarEnabled(getState) || !getState()['features/base/conference'].conference) {
            return result;
        }

        _syncAllowedSpeakers(dispatch, getState, prevShared);
        _onLocalAccessChanged(dispatch, getState, wasSpeaker);

        return result;
    }
    }

    return next(action);
});
