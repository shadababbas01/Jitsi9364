import { CONFERENCE_WILL_LEAVE } from '../base/conference/actionTypes';
import ReducerRegistry from '../base/redux/ReducerRegistry';

import {
    SET_WEBINAR_ALLOWED_SPEAKERS,
    SET_WEBINAR_PROMOTED_PRESENTERS,
    WEBINAR_PANEL_CLOSE,
    WEBINAR_PANEL_OPEN
} from './actionTypes';

export interface IWebinarState {

    /**
     * Viewer ids with temporary microphone access: the local fast-path copy kept in step with the shared
     * conference metadata, which remains the authority.
     */
    allowedSpeakers: string[];

    /**
     * Whether the "Manage Visitors" (audience) panel is open.
     */
    panelOpen: boolean;

    /**
     * Viewers this client promoted to presenter during the session.
     */
    promotedPresenters: string[];
}

const DEFAULT_STATE: IWebinarState = {
    allowedSpeakers: [],
    panelOpen: false,
    promotedPresenters: []
};

ReducerRegistry.register<IWebinarState>('features/webinar', (state = DEFAULT_STATE, action): IWebinarState => {
    switch (action.type) {
    case WEBINAR_PANEL_OPEN:
        return { ...state, panelOpen: true };

    case WEBINAR_PANEL_CLOSE:
        return { ...state, panelOpen: false };

    case SET_WEBINAR_ALLOWED_SPEAKERS:
        return { ...state, allowedSpeakers: action.ids };

    case SET_WEBINAR_PROMOTED_PRESENTERS:
        return { ...state, promotedPresenters: action.ids };

    case CONFERENCE_WILL_LEAVE:
        // Grants and promotions are keyed by participant id, which changes on every join, so nothing of one
        // conference may survive into the next one. A redirect keeps the same session going.
        return action.isRedirect ? state : DEFAULT_STATE;
    }

    return state;
});
