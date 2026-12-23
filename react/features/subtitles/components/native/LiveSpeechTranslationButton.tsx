import React from 'react';
import { Text, View } from 'react-native';
import { connect } from 'react-redux';

import { IReduxState } from '../../../app/types';
import { translate } from '../../../base/i18n/functions';
import { IconTranslate } from '../../../base/icons/svg';
import { isLocalParticipantModerator } from '../../../base/participants/functions';
import AbstractButton, { IProps as AbstractButtonProps } from '../../../base/toolbox/components/AbstractButton';
import { showNotification } from '../../../notifications/actions';
import { NOTIFICATION_TIMEOUT_TYPE } from '../../../notifications/constants';
import { isWorkshopVisitor } from '../../../webinar/functions';
import { setRequestingSubtitles, setSubtitlesPanelOpen } from '../../actions.any';
import { isLiveTranscriptionActive } from '../../functions.any';

interface ILiveCaptionsOverflowButtonProps extends AbstractButtonProps {

    /**
     * Whether the local participant may start a session for the room (moderators only).
     */
    _canStart: boolean;
    _isLiveCaptionsActive: boolean;
    _language: string | null;
}

/**
 * The "Active" status shown at the end of a menu row whose feature is running.
 */
export const liveCaptionsActiveStyles = {
    rowStatus: {
        alignItems: 'center' as const,
        flexDirection: 'row' as const,
        marginLeft: 'auto' as const
    },
    statusDot: {
        backgroundColor: '#7CE39B',
        borderRadius: 999,
        height: 8,
        marginRight: 8,
        width: 8
    },
    statusText: {
        color: '#7CE39B',
        fontSize: 12
    }
};

/**
 * Starts live speech translation for the room or reopens its panel. Used as a row of the overflow menu and as a round
 * button of the bottom toolbar.
 */
class LiveSpeechTranslationButton extends AbstractButton<ILiveCaptionsOverflowButtonProps> {
    override accessibilityLabel = 'liveCaptionsPanel.liveSpeechTranslation';
    override icon = IconTranslate;
    override label = 'liveCaptionsPanel.liveSpeechTranslation';

    /**
     * Starts live speech translation for the meeting, or brings its panel back when it is already running.
     *
     * Deliberately not a toggle. Ending the session takes captions away from everybody in the room, and an entry
     * which starts it on one press and ends it on the next puts that one mistaken press away - from the moderator
     * who most likely only wanted to look at the transcript again after closing it. So a press while it is running
     * reopens the panel, and ending it lives in one place: "Stop captions", inside the panel, where the thing being
     * stopped is on screen in front of whoever is stopping it.
     *
     * Starting is the whole of what a press does. The session middleware announces it to everybody else, brings up
     * the transcription connection and opens the panel, so this has to know about none of them.
     *
     * The language is passed through as it stands rather than reset: which language this listener reads in is their
     * own standing choice and is no part of what the room is being told.
     *
     * @returns {void}
     */
    override _handleClick() {
        const { _canStart, _isLiveCaptionsActive, _language, dispatch } = this.props;

        if (_isLiveCaptionsActive) {
            dispatch(setSubtitlesPanelOpen(true));

            return;
        }

        // Only a moderator starts a session for the room. A webinar viewer is shown the entry anyway, and is told
        // that it opens once a presenter turns it on.
        if (!_canStart) {
            dispatch(showNotification({
                descriptionKey: 'webinar.notify.liveTranslationNotStartedDescription',
                titleKey: 'webinar.notify.liveTranslationNotStartedTitle'
            }, NOTIFICATION_TIMEOUT_TYPE.SHORT));

            return;
        }

        dispatch(setRequestingSubtitles(true, false, _language));
    }

    override _getElementAfter() {
        // The "Active" status belongs to a labelled menu row, not to a round toolbar button.
        if (!this.props._isLiveCaptionsActive || !this.props.showLabel) {
            return null;
        }

        return (
            <View style = { liveCaptionsActiveStyles.rowStatus }>
                <View style = { liveCaptionsActiveStyles.statusDot } />
                <Text style = { liveCaptionsActiveStyles.statusText }>
                    { this.props.t('voiceTranslation.active') }
                </Text>
            </View>
        );
    }

    override _isToggled() {
        return this.props._isLiveCaptionsActive;
    }
}


export default translate(connect((state: IReduxState) => ({
    _canStart: isLocalParticipantModerator(state),
    _isLiveCaptionsActive: isLiveTranscriptionActive(state),
    _language: state['features/subtitles']._language,

    // A moderator always has it, because starting the session is theirs to do. A webinar viewer always has it too, and
    // is told when there is nothing to open yet. Everybody else is shown it only once a moderator has turned it on.
    visible: isLocalParticipantModerator(state) || isLiveTranscriptionActive(state) || isWorkshopVisitor(state)
}))(LiveSpeechTranslationButton));
