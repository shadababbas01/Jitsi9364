import { IStateful } from '../base/app/types';
import { toState } from '../base/redux/functions';

/**
 * Tells whether or not the notifications should be displayed within
 * the conference feature based on the current Redux state.
 *
 * @param {Object|Function} stateful - The redux store state.
 * @returns {boolean}
 */
export function shouldDisplayNotifications(stateful: IStateful) {
    const state = toState(stateful);
    const { calleeInfoVisible } = state['features/invite'];

    return !calleeInfoVisible;
}


/**
 *
 * Returns true if polls feature is disabled.
 *
 * @param {(Function|Object)} stateful - The (whole) redux state, or redux's
 * {@code getState} function to be used to retrieve the state
 * features/base/config.
 * @returns {boolean}
 */
export function arePollsDisabled(stateful: IStateful) {
    const state = toState(stateful);

    // Polls travel as ordinary conference messages (see polls/middleware), so they do not need the backend polls
    // component that conference.getPolls().isSupported() looks for; Melp deployments do not run it. As on web, only
    // the config switch turns them off.
    return Boolean(state['features/base/config']?.disablePolls);
}
