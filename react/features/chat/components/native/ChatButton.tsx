import { NativeModules } from 'react-native';
import { connect } from 'react-redux';

import { IReduxState } from '../../../app/types';
import { CHAT_ENABLED } from '../../../base/flags/constants';
import { getFeatureFlag } from '../../../base/flags/functions';
import { translate } from '../../../base/i18n/functions';
import { IconMessage, IconMessageDot } from '../../../base/icons/svg';
import AbstractButton, { IProps as AbstractButtonProps } from '../../../base/toolbox/components/AbstractButton';
import { navigate } from '../../../mobile/navigation/components/conference/ConferenceNavigationContainerRef';
import { screen } from '../../../mobile/navigation/routes';
import { isChatDisabled } from '../../functions';

interface IProps extends AbstractButtonProps {

    /**
     * Whether the local participant is a webinar viewer, who opens the meeting's own chat.
     */
    _isWebinarViewer?: boolean;

    /**
     * Unread state received from the conference's native newMessage event.
     */
    ismessage?: boolean;

    /**
     * Clears the shared audio and video message indicator when chat opens.
     */
    setMessagestate?: (state: boolean) => void;
}

/**
 * Implements an {@link AbstractButton} to open the chat screen on mobile.
 */
class ChatButton extends AbstractButton<IProps> {
    override accessibilityLabel = 'toolbar.accessibilityLabel.chat';
    override icon = IconMessage;
    override label = 'toolbar.chat';
    override toggledIcon = IconMessageDot;

    /**
     * Handles clicking / pressing the button, and opens the appropriate dialog.
     *
     * @private
     * @returns {void}
     */
    override _handleClick() {
        this.props.setMessagestate?.(false);

        // A webinar viewer opens the meeting's own chat; everybody else the host app's conversation screen.
        if (this.props._isWebinarViewer) {
            navigate(screen.conference.chat);

            return;
        }

        NativeModules.NativeCallsNew.OpenChat();
    }

    /**
     * Renders the button toggled when there are unread messages.
     *
     * @protected
     * @returns {boolean}
     */
    override _isToggled() {
        return Boolean(this.props.ismessage);
    }
}

/**
 * Maps part of the redux state to the component's props.
 *
 * @param {Object} state - The Redux state.
 * @param {Object} ownProps - The properties explicitly passed to the component instance.
 * @returns {IProps}
 */
function _mapStateToProps(state: IReduxState, ownProps: any) {
    const enabled = getFeatureFlag(state, CHAT_ENABLED, true) && !isChatDisabled(state);
    const { visible = enabled } = ownProps;

    return {
        _isWebinarViewer: _isWebinarViewer(state),
        visible
    };
}

/**
 * Whether the local participant is a webinar viewer. Read from the state directly, as features/webinar does, so that
 * this button keeps its few dependencies.
 *
 * @param {IReduxState} state - The Redux state.
 * @returns {boolean}
 */
function _isWebinarViewer(state: IReduxState): boolean {
    return Boolean(
        state['features/visitors']?.iAmVisitor
        && state['features/base/config']?.enableWebinar
        && state['features/base/jwt']?.isWorkshop === true
    );
}

export default translate(connect(_mapStateToProps)(ChatButton));
