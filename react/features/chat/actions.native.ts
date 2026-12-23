import { IStore } from '../app/types';
import { IParticipant } from '../base/participants/types';
import { enterPictureInPicture } from '../mobile/picture-in-picture/actions';
import { navigate } from '../mobile/navigation/components/conference/ConferenceNavigationContainerRef';
import { screen } from '../mobile/navigation/routes';

import { OPEN_CHAT } from './actionTypes';
import { setFocusedTab } from './actions.any';
import { ChatTabs } from './constants';

export * from './actions.any';

/**
 * Displays the chat panel with the CHAT tab active.
 *
 * @param {Object} participant - The recipient for the private chat.
 * @param {boolean} _disablePolls - Unused: chat always opens on the chat screen. Kept for callers.
 *
 * @returns {Function}
 */
export function openChat(participant?: IParticipant | undefined | Object, _disablePolls?: boolean) {
    return (dispatch: IStore['dispatch']) => {
        // The tabbed screen holds only polls in this app, so chat always opens on the chat screen.
        navigate(screen.conference.chat);

        dispatch(setFocusedTab(ChatTabs.CHAT));
        dispatch({
            participant,
            type: OPEN_CHAT
        });

        dispatch(enterPictureInPicture());
    };
}
