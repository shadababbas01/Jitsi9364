import { IReduxState } from '../app/types';
import { IStateful } from '../base/app/types';
import { MODERATOR_GRANTED_FEATURES } from '../base/conference/constants';
import { getModeratorFeatureAccess } from '../base/conference/functions';
import {
    getDominantSpeakerParticipant,
    getLocalParticipant,
    getRaiseHandsQueue,
    getRemoteParticipants,
    hasRaisedHand,
    isLocalParticipantModerator,
    isParticipantModerator,
    isScreenShareParticipant
} from '../base/participants/functions';
import { IParticipant } from '../base/participants/types';
import { toState } from '../base/redux/functions';
import { iAmVisitor } from '../visitors/functions';

/**
 * One row of the audience ("Manage Visitors") list.
 */
export interface IWebinarAudienceRow {

    /**
     * Whether the viewer currently has temporary microphone access.
     */
    hasAudioAccess: boolean;

    /**
     * Whether the viewer's hand is raised.
     */
    hasRaisedHand: boolean;

    /**
     * The participant id.
     */
    id: string;

    /**
     * Whether the viewer has microphone access and is the dominant speaker.
     */
    isSpeaking: boolean;

    /**
     * The display name, empty when the participant has none.
     */
    name: string;

    /**
     * When the hand was raised, 0 when it is not.
     */
    raisedHandTimestamp: number;
}

/**
 * Reads a JWT claim that issuers send as a boolean, a string or a number.
 *
 * @param {unknown} value - The claim value.
 * @returns {boolean}
 */
function _isTruthyClaim(value: unknown): boolean {
    return value === true || value === 'true' || value === 1 || value === '1';
}

/**
 * Whether the "Manage Visitors" panel is open.
 *
 * @param {IStateful} stateful - The redux store or {@code getState} function.
 * @returns {boolean}
 */
export function isWebinarPanelOpen(stateful: IStateful): boolean {
    return Boolean(toState(stateful)['features/webinar']?.panelOpen);
}

/**
 * Whether the current conference is a webinar session. Both keys are required: the deployment-wide
 * {@code config.enableWebinar} capability AND a JWT carrying the boolean {@code isWorkshop: true}.
 *
 * @param {IStateful} stateful - The redux store or {@code getState} function.
 * @returns {boolean}
 */
export function isWorkshopWebinarEnabled(stateful: IStateful): boolean {
    const state = toState(stateful);

    return Boolean(
        state['features/base/config'].enableWebinar
        && state['features/base/jwt'].isWorkshop === true
    );
}

/**
 * Whether the local user is an original webinar presenter, i.e. the JWT {@code moderator} claim is set.
 * The claim is known before joining and never changes, unlike the MUC role Jicofo grants after the join.
 *
 * @param {IStateful} stateful - The redux store or {@code getState} function.
 * @returns {boolean}
 */
export function isJwtWorkshopPresenter(stateful: IStateful): boolean {
    return isWorkshopWebinarEnabled(stateful) && _isTruthyClaim(toState(stateful)['features/base/jwt'].moderator);
}

/**
 * Whether the local user is a webinar viewer.
 *
 * @param {IStateful} stateful - The redux store or {@code getState} function.
 * @returns {boolean}
 */
export function isWorkshopVisitor(stateful: IStateful): boolean {
    return isWorkshopWebinarEnabled(stateful) && iAmVisitor(stateful);
}

/**
 * Whether the local user must not publish media as a webinar viewer. Unlike {@link isWorkshopVisitor} this also
 * holds before the viewer flip at CONFERENCE_JOINED, when the JWT already says the user is not a presenter.
 *
 * @param {IStateful} stateful - The redux store or {@code getState} function.
 * @returns {boolean}
 */
export function isWorkshopMediaRestricted(stateful: IStateful): boolean {
    if (!isWorkshopWebinarEnabled(stateful)) {
        return false;
    }

    return iAmVisitor(stateful) || !(isJwtWorkshopPresenter(stateful) || isLocalParticipantModerator(stateful));
}

/**
 * Whether the local user may manage the webinar audience: original JWT presenters and viewers promoted
 * to presenter (MUC moderators) during the session.
 *
 * @param {IStateful} stateful - The redux store or {@code getState} function.
 * @returns {boolean}
 */
export function canLocalManageVisitors(stateful: IStateful): boolean {
    if (!isWorkshopWebinarEnabled(stateful)) {
        return false;
    }

    return isJwtWorkshopPresenter(stateful) || isLocalParticipantModerator(stateful);
}

/**
 * Returns the viewers this client promoted to presenter during the session.
 *
 * @param {IStateful} stateful - The redux store or {@code getState} function.
 * @returns {string[]}
 */
export function getPromotedPresenters(stateful: IStateful): string[] {
    return toState(stateful)['features/webinar']?.promotedPresenters ?? [];
}

/**
 * Returns the participant ids granted temporary microphone access in the shared conference metadata.
 *
 * @param {IStateful} stateful - The redux store or {@code getState} function.
 * @returns {string[]}
 */
export function getSharedAllowedSpeakers(stateful: IStateful): string[] {
    const featureAccess = getModeratorFeatureAccess(stateful);

    return Object.keys(featureAccess)
        .filter(id => Boolean(featureAccess[id]?.[MODERATOR_GRANTED_FEATURES.WEBINAR_AUDIO]));
}

/**
 * Returns the participant ids with temporary microphone access: the shared metadata plus the local fast path
 * filled by the endpoint message before the metadata arrives.
 *
 * @param {IStateful} stateful - The redux store or {@code getState} function.
 * @returns {string[]}
 */
export function getAllowedSpeakers(stateful: IStateful): string[] {
    const state = toState(stateful);
    const localAllowed = state['features/webinar']?.allowedSpeakers ?? [];

    return Array.from(new Set([ ...getSharedAllowedSpeakers(state), ...localAllowed ]));
}

/**
 * Whether the local user is a webinar viewer granted temporary microphone access. This decides whether the
 * microphone control is shown; see {@link isLocalWebinarSpeakerAuthorized} for whether it may be used.
 *
 * @param {IStateful} stateful - The redux store or {@code getState} function.
 * @returns {boolean}
 */
export function isLocalWebinarSpeaker(stateful: IStateful): boolean {
    if (!isWorkshopWebinarEnabled(stateful)) {
        return false;
    }

    const localId = getLocalParticipant(stateful)?.id;

    return Boolean(localId && getAllowedSpeakers(stateful).includes(localId));
}

/**
 * Whether the shared conference metadata authorizes the local viewer to publish audio. The media publish
 * gate reads only the metadata, so unmuting is allowed only once this holds; an endpoint message alone
 * never authorizes publishing.
 *
 * @param {IStateful} stateful - The redux store or {@code getState} function.
 * @returns {boolean}
 */
export function isLocalWebinarSpeakerAuthorized(stateful: IStateful): boolean {
    if (!isWorkshopWebinarEnabled(stateful)) {
        return false;
    }

    const localId = getLocalParticipant(stateful)?.id;

    return Boolean(localId && getSharedAllowedSpeakers(stateful).includes(localId));
}

/**
 * Whether a participant belongs to the webinar audience: a real, non-moderator person. Screen shares,
 * shared videos, whiteboards and other fake participants and bots are never audience members.
 *
 * @param {IParticipant} participant - The participant.
 * @returns {boolean}
 */
export function isWebinarAudienceMember(participant?: IParticipant): boolean {
    return Boolean(
        participant
        && !isParticipantModerator(participant)
        && !isScreenShareParticipant(participant)
        && !participant.fakeParticipant
        && !participant.botType
    );
}

/**
 * Compares two audience rows: raised hands first (oldest hand first), then speaking viewers, then by name.
 *
 * @param {IWebinarAudienceRow} a - The first row.
 * @param {IWebinarAudienceRow} b - The second row.
 * @returns {number}
 */
function _compareAudienceRows(a: IWebinarAudienceRow, b: IWebinarAudienceRow): number {
    if (a.hasRaisedHand !== b.hasRaisedHand) {
        return a.hasRaisedHand ? -1 : 1;
    }
    if (a.hasRaisedHand && a.raisedHandTimestamp !== b.raisedHandTimestamp) {
        return a.raisedHandTimestamp - b.raisedHandTimestamp;
    }
    if (a.isSpeaking !== b.isSpeaking) {
        return a.isSpeaking ? -1 : 1;
    }

    return a.name.localeCompare(b.name);
}

let _audienceRowsCache: {
    allowedSpeakers: string[];
    participants: IReduxState['features/base/participants'];
    rows: IWebinarAudienceRow[];
} | undefined;

/**
 * Returns the sorted rows of the audience list. "Speaking" uses the dominant speaker together with granted
 * microphone access: the speakers list goes stale after a mute or a revoke. The result is memoized on the
 * participants slice and the allowed speakers, so unrelated state changes return the same array.
 *
 * @param {IReduxState} state - The redux state.
 * @returns {IWebinarAudienceRow[]}
 */
export function getWebinarAudienceRows(state: IReduxState): IWebinarAudienceRow[] {
    if (!isWorkshopWebinarEnabled(state)) {
        return [];
    }

    const participants = state['features/base/participants'];
    const allowedSpeakers = getAllowedSpeakers(state);

    if (_audienceRowsCache
            && _audienceRowsCache.participants === participants
            && _audienceRowsCache.allowedSpeakers.length === allowedSpeakers.length
            && _audienceRowsCache.allowedSpeakers.every(id => allowedSpeakers.includes(id))) {
        return _audienceRowsCache.rows;
    }

    const dominantSpeakerId = getDominantSpeakerParticipant(state)?.id;
    const raisedHandTimestamps = new Map(
        getRaiseHandsQueue(state).map(entry => [ entry.id, entry.raisedHandTimestamp ]));
    const local = getLocalParticipant(state);
    const candidates: IParticipant[] = [
        ...(local ? [ local ] : []),
        ...getRemoteParticipants(state).values()
    ];
    const rows = candidates
        .filter(isWebinarAudienceMember)
        .map(participant => {
            const hasAudioAccess = allowedSpeakers.includes(participant.id);
            const raisedHand = hasRaisedHand(participant);

            return {
                hasAudioAccess,
                hasRaisedHand: raisedHand,
                id: participant.id,
                isSpeaking: hasAudioAccess && dominantSpeakerId === participant.id,
                name: participant.name?.trim() ?? '',
                raisedHandTimestamp: raisedHand
                    ? raisedHandTimestamps.get(participant.id) ?? participant.raisedHandTimestamp ?? 0
                    : 0
            };
        })
        .sort(_compareAudienceRows);

    _audienceRowsCache = {
        allowedSpeakers,
        participants,
        rows
    };

    return rows;
}
