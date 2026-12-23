import { IStore } from '../app/types';
import { updateConferenceMetadata } from '../base/conference/actions.any';
import { MODERATOR_GRANTED_FEATURES } from '../base/conference/constants';
import { IConferenceMetadata, IModeratorFeatureAccess } from '../base/conference/reducer';
import { grantModerator, kickParticipant } from '../base/participants/actions';
import { isLocalParticipantModerator } from '../base/participants/functions';

import {
    SET_WEBINAR_ALLOWED_SPEAKERS,
    SET_WEBINAR_PROMOTED_PRESENTERS,
    WEBINAR_PANEL_CLOSE,
    WEBINAR_PANEL_OPEN
} from './actionTypes';
import { WEBINAR_ENDPOINT_MESSAGE } from './constants';
import { isWorkshopWebinarEnabled } from './functions';
import logger from './logger';

/**
 * Opens the "Manage Visitors" (audience) panel.
 *
 * @returns {{ type: WEBINAR_PANEL_OPEN }}
 */
export function openManageVisitors() {
    return {
        type: WEBINAR_PANEL_OPEN
    };
}

/**
 * Closes the "Manage Visitors" (audience) panel.
 *
 * @returns {{ type: WEBINAR_PANEL_CLOSE }}
 */
export function closeManageVisitors() {
    return {
        type: WEBINAR_PANEL_CLOSE
    };
}

/**
 * Replaces the local list of viewers with temporary microphone access.
 *
 * @param {string[]} ids - The participant ids.
 * @returns {{ type: SET_WEBINAR_ALLOWED_SPEAKERS, ids: string[] }}
 */
export function setAllowedSpeakers(ids: string[]) {
    return {
        type: SET_WEBINAR_ALLOWED_SPEAKERS,
        ids
    };
}

/**
 * Whether the local user may run a presenter-only audience action right now. The server enforces the
 * moderator role for promote and kick; this keeps the client from sending requests it cannot make.
 *
 * @param {Function} getState - The redux getState function.
 * @param {string} actionName - The action, for the log.
 * @returns {boolean}
 */
function _canManage(getState: IStore['getState'], actionName: string): boolean {
    const state = getState();

    if (isWorkshopWebinarEnabled(state) && isLocalParticipantModerator(state)) {
        return true;
    }

    logger.warn(`webinar: ${actionName} ignored, the local participant is not a webinar moderator`);

    return false;
}

/**
 * Promotes a viewer to presenter by granting them the moderator role.
 *
 * @param {string} participantId - The viewer's participant id.
 * @returns {Function}
 */
export function promoteVisitor(participantId: string) {
    return (dispatch: IStore['dispatch'], getState: IStore['getState']) => {
        if (!_canManage(getState, 'promote')) {
            return;
        }

        dispatch(grantModerator(participantId));

        const current = getState()['features/webinar'].promotedPresenters;

        dispatch({
            type: SET_WEBINAR_PROMOTED_PRESENTERS,
            ids: Array.from(new Set([ ...current, participantId ]))
        });
    };
}

/**
 * Removes an audience member from the session.
 *
 * @param {string} participantId - The participant id.
 * @returns {Function}
 */
export function removeVisitor(participantId: string) {
    return (dispatch: IStore['dispatch'], getState: IStore['getState']) => {
        if (_canManage(getState, 'remove')) {
            dispatch(kickParticipant(participantId));
        }
    };
}

/**
 * Builds the next {@code permissions} metadata with the viewer's webinar audio grant set or cleared. Every
 * other permission, such as local recording grants in the same map, is kept as it is.
 *
 * @param {Object} permissions - The current permissions metadata.
 * @param {string} participantId - The viewer's participant id.
 * @param {boolean} allow - Whether to grant or revoke.
 * @returns {Object}
 */
function _buildPermissions(
        permissions: IConferenceMetadata['permissions'] = {},
        participantId: string,
        allow: boolean): NonNullable<IConferenceMetadata['permissions']> {
    const featureAccess: IModeratorFeatureAccess = { ...(permissions.featureAccess || {}) };
    const participantAccess = { ...(featureAccess[participantId] || {}) };

    if (allow) {
        participantAccess[MODERATOR_GRANTED_FEATURES.WEBINAR_AUDIO] = true;
    } else {
        delete participantAccess[MODERATOR_GRANTED_FEATURES.WEBINAR_AUDIO];
    }

    if (Object.keys(participantAccess).length) {
        featureAccess[participantId] = participantAccess;
    } else {
        delete featureAccess[participantId];
    }

    return {
        ...permissions,
        featureAccess
    };
}

/**
 * Grants or revokes a viewer's temporary microphone access. The viewer stays a viewer: no camera, no tile,
 * not on stage. The shared conference metadata is the source of truth; the endpoint message is a fast path
 * so the viewer's control appears without waiting for the metadata.
 *
 * @param {string} participantId - The viewer's participant id.
 * @param {boolean} allow - Whether the viewer may publish audio.
 * @returns {Function}
 */
export function setVisitorAudio(participantId: string, allow: boolean) {
    return (dispatch: IStore['dispatch'], getState: IStore['getState']) => {
        if (!_canManage(getState, allow ? 'allow audio' : 'revoke audio')) {
            return;
        }

        const state = getState();
        const current = state['features/webinar'].allowedSpeakers;

        dispatch(setAllowedSpeakers(allow
            ? Array.from(new Set([ ...current, participantId ]))
            : current.filter(id => id !== participantId)));

        const { conference, metadata } = state['features/base/conference'];
        const metadataHandler = conference?.getMetadataHandler?.();
        const currentMetadata: IConferenceMetadata | undefined = metadataHandler?.getMetadata?.() || metadata;
        const nextPermissions = _buildPermissions(currentMetadata?.permissions, participantId, allow);

        metadataHandler?.setMetadata('permissions', nextPermissions);
        dispatch(updateConferenceMetadata({
            ...(currentMetadata || {}),
            permissions: nextPermissions
        } as IConferenceMetadata));

        try {
            conference?.sendEndpointMessage(participantId, {
                allow,
                name: WEBINAR_ENDPOINT_MESSAGE,
                participantId
            });
        } catch (error) {
            // The viewer may have left; the metadata already carries the change.
            logger.warn(`webinar: audio ${allow ? 'grant' : 'revoke'} message not delivered`, error);
        }
    };
}
