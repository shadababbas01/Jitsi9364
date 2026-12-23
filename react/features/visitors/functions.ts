import { IReduxState } from '../app/types';
import { IStateful } from '../base/app/types';
import { MEET_FEATURES } from '../base/jwt/constants';
import { isJwtFeatureEnabled } from '../base/jwt/functions';
import {
    getLocalParticipant,
    getRemoteParticipants,
    isParticipantModerator,
    isScreenShareParticipant
} from '../base/participants/functions';
import { IParticipant } from '../base/participants/types';
import { toState } from '../base/redux/functions';

/**
 * Whether this is a webinar session: {@code config.enableWebinar} and a JWT with {@code isWorkshop: true}.
 * Kept here rather than imported from features/webinar, which imports this module.
 *
 * @param {IReduxState} state - The redux state.
 * @returns {boolean}
 */
function _isWebinarSession(state: IReduxState): boolean {
    return Boolean(state['features/base/config'].enableWebinar && state['features/base/jwt'].isWorkshop === true);
}

/**
 * Whether a participant counts as a webinar viewer: a real person without the moderator role.
 *
 * @param {IParticipant} participant - The participant.
 * @returns {boolean}
 */
function _isCountableWebinarViewer(participant?: IParticipant): boolean {
    return Boolean(
        participant
        && !isParticipantModerator(participant)
        && !isScreenShareParticipant(participant)
        && !participant.fakeParticipant
        && !participant.botType
    );
}

/**
 * A short string to represent the number of visitors.
 * Over 1000 we show numbers like 1.0 K or 9.5 K.
 *
 * @param {number} visitorsCount - The number of visitors to shorten.
 *
 * @returns {string} Short string representing the number of visitors.
 */
export function getVisitorsShortText(visitorsCount: number) {
    return visitorsCount >= 1000 ? `${Math.round(visitorsCount / 100) / 10} K` : String(visitorsCount);
}

/**
 * Selector to return a list of promotion requests from visitors.
 *
 * @param {IReduxState} state - State object.
 * @returns {Array<Object>}
 */
export function getPromotionRequests(state: IReduxState) {
    return state['features/visitors'].promotionRequests;
}

/**
 * Whether current UI is in visitor mode.
 *
 * @param {Function|Object} stateful - The redux store or {@code getState}
 * function.
 * @returns {boolean} Whether iAmVisitor is set.
 */
export function iAmVisitor(stateful: IStateful) {
    return toState(stateful)['features/visitors'].iAmVisitor;
}

/**
 * Returns the number of visitors.
 *
 * @param {Function|Object} stateful - The redux store or {@code getState}
 * function.
 * @returns {number} - The number of visitors.
 */
export function getVisitorsCount(stateful: IStateful) {
    const state = toState(stateful);
    const { hideVisitorCountForVisitors } = state['features/base/config'].visitors || {};
    const isVisitor = state['features/visitors'].iAmVisitor;

    if (isVisitor && hideVisitorCountForVisitors) {
        return 0;
    }

    // Webinar viewers share the presenters' MUC, so the server-side visitor count stays empty: count them here.
    if (_isWebinarSession(state)) {
        const local = getLocalParticipant(state);
        let count = _isCountableWebinarViewer(local) ? 1 : 0;

        for (const participant of getRemoteParticipants(state).values()) {
            _isCountableWebinarViewer(participant) && count++;
        }

        return count;
    }

    return state['features/visitors'].count ?? 0;
}

/**
 * Returns the number of visitors that are waiting in queue.
 *
 * @param {Function|Object} stateful - The redux store or {@code getState}
 * function.
 * @returns {number} - The number of visitors in queue.
 */
export function getVisitorsInQueueCount(stateful: IStateful) {
    const state = toState(stateful);

    // In a webinar the "queue" is every viewer already in the room while the session is not live.
    if (_isWebinarSession(state) && state['features/base/conference'].metadata?.visitors?.live === false) {
        return getVisitorsCount(state);
    }

    return state['features/visitors'].inQueueCount ?? 0;
}

/**
 * Whether visitor mode is supported.
 *
 * @param {Function|Object} stateful - The redux store or {@code getState}
 * function.
 * @returns {boolean} Whether visitor moder is supported.
 */
export function isVisitorsSupported(stateful: IStateful) {
    return toState(stateful)['features/visitors'].supported;
}

/**
 * Returns the current visitor list.
 *
 * @param {IStateful} stateful - The redux store or {@code getState} function.
 * @returns {Array<Object>}
 */
export function getVisitorsList(stateful: IStateful) {
    return toState(stateful)['features/visitors'].visitors ?? [];
}

/**
 * Whether the visitors list websocket subscription has been requested.
 *
 * @param {IStateful} stateful - The redux store or {@code getState} function.
 * @returns {boolean}
 */
export function isVisitorsListSubscribed(stateful: IStateful) {
    return toState(stateful)['features/visitors'].visitorsListSubscribed;
}

/**
 * Whether visitor mode is live.
 *
 * @param {Function|Object} stateful - The redux store or {@code getState}
 * function.
 * @returns {boolean} Whether visitor moder is live.
 */
export function isVisitorsLive(stateful: IStateful) {
    return toState(stateful)['features/base/conference'].metadata?.visitors?.live;
}

/**
 * Whether to show visitor queue screen.
 *
 * @param {Function|Object} stateful - The redux store or {@code getState}
 * function.
 * @returns {boolean} Whether current participant is visitor and is in queue.
 */
export function showVisitorsQueue(stateful: IStateful) {
    const state = toState(stateful);

    return Boolean(
        state['features/visitors'].inQueue
        || (_isWebinarSession(state)
            && state['features/visitors'].iAmVisitor
            && state['features/base/conference'].metadata?.visitors?.live === false)
    );
}

/**
 * Checks if the visitors list feature is enabled based on JWT and config.js.
 *
 * @param {IReduxState} state - The redux state.
 * @returns {boolean} Whether the feature is allowed.
 */
export function isVisitorsListEnabled(state: IReduxState): boolean {
    const { visitors: visitorsConfig } = state['features/base/config'];

    if (!visitorsConfig?.queueService) { // if the queue service is not configured, we can't retrieve the visitors list
        return false;
    }

    return isJwtFeatureEnabled(state, MEET_FEATURES.LIST_VISITORS, false);
}

/**
 * Determines whether the current visitors list should be displayed.
 *
 * @param {IStateful} stateful - The redux store or {@code getState} function.
 * @returns {boolean} Whether the visitors list should be shown.
 */
export function shouldDisplayCurrentVisitorsList(stateful: IStateful): boolean {
    const state = toState(stateful);

    return isVisitorsListEnabled(state) && getVisitorsCount(state) > 0;
}

/**
 * Returns display name, falling back to the default remote display name
 * from config, or 'Fellow Jitster' if neither is available.
 *
 * @param {IReduxState} state - The Redux state.
 * @param {string} [displayName] - Optional display name to use if available.
 * @returns {string} - The display name.
 */
export function getDisplayName(state: IReduxState, displayName?: string): string {
    return displayName || state['features/base/config'].defaultRemoteDisplayName || 'Fellow Jitster';
}
