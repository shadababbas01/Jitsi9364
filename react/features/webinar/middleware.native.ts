import { hideSheet } from '../base/dialog/actions';
import { PARTICIPANT_UPDATED } from '../base/participants/actionTypes';
import { getLocalParticipant, isLocalParticipantModerator } from '../base/participants/functions';
import MiddlewareRegistry from '../base/redux/MiddlewareRegistry';
import { selectParticipantInLargeVideo } from '../large-video/actions.any';
import {
    conferenceNavigationRef,
    goBack,
    navigate
} from '../mobile/navigation/components/conference/ConferenceNavigationContainerRef';
import { screen } from '../mobile/navigation/routes';

import { WEBINAR_PANEL_CLOSE, WEBINAR_PANEL_OPEN } from './actionTypes';
import { closeManageVisitors } from './actions';
import { isWebinarPanelOpen, isWorkshopWebinarEnabled } from './functions';
import logger from './logger';

/**
 * Whether the audience screen is the current conference screen.
 *
 * @returns {boolean}
 */
function _isAudienceScreenShown(): boolean {
    return conferenceNavigationRef.current?.getCurrentRoute()?.name === screen.conference.audience;
}

/**
 * Native glue for the webinar audience panel: the panel is a conference screen, opened the same way from the
 * overflow menu and from the raise-hand notification.
 */
MiddlewareRegistry.register(({ dispatch, getState }) => next => action => {
    switch (action.type) {
    case WEBINAR_PANEL_OPEN: {
        const state = getState();

        // Managing the audience needs the moderator role, which a JWT presenter gets a moment after joining.
        if (!isWorkshopWebinarEnabled(state) || !isLocalParticipantModerator(state)) {
            logger.warn('webinar: the audience panel needs the moderator role');

            return;
        }

        const result = next(action);

        // The overflow menu is a sheet over the conference: close it before showing the screen.
        dispatch(hideSheet());
        _isAudienceScreenShown() || navigate(screen.conference.audience);

        return result;
    }
    case WEBINAR_PANEL_CLOSE: {
        const result = next(action);

        _isAudienceScreenShown() && goBack();

        return result;
    }
    case PARTICIPANT_UPDATED: {
        const result = next(action);

        if (typeof action.participant?.role === 'undefined' || !isWorkshopWebinarEnabled(getState)) {
            return result;
        }

        // A role change moves someone between the audience and the presenters, so the stage may change hands.
        dispatch(selectParticipantInLargeVideo());

        const isLocal = action.participant.id === getLocalParticipant(getState)?.id;

        if (isLocal && isWebinarPanelOpen(getState) && !isLocalParticipantModerator(getState)) {
            dispatch(closeManageVisitors());
        }

        return result;
    }
    }

    return next(action);
});
