import React from 'react';
import { View, ViewStyle } from 'react-native';
import { connect } from 'react-redux';

import { IReduxState } from '../../../app/types';
import { translate } from '../../../base/i18n/functions';
import { IconPoll } from '../../../base/icons/svg';
import AbstractButton, { IProps as AbstractButtonProps } from '../../../base/toolbox/components/AbstractButton';
import { setFocusedTab } from '../../../chat/actions.any';
import { ChatTabs } from '../../../chat/constants';
import { arePollsDisabled } from '../../../conference/functions.any';
import { navigate } from '../../../mobile/navigation/components/conference/ConferenceNavigationContainerRef';
import { screen } from '../../../mobile/navigation/routes';
import { resetNbUnreadPollsMessages } from '../../actions';
import { getUnreadPollCount } from '../../functions';

interface IProps extends AbstractButtonProps {

    /**
     * Whether a poll arrived that has not been looked at yet.
     */
    _hasUnreadPolls: boolean;
}

/**
 * The colour of the unread polls dot.
 */
const UNREAD_DOT_COLOR = '#EE4136';

const styles = {
    container: {
        position: 'relative'
    },
    unreadDot: {
        backgroundColor: UNREAD_DOT_COLOR,
        borderColor: '#FFFFFF',
        borderRadius: 6,
        borderWidth: 1.5,
        height: 12,
        position: 'absolute',
        right: 4,
        top: 4,
        width: 12
    }
};

/**
 * Opens the polls screen. A red dot shows while a received poll has not been looked at; opening polls clears it.
 */
class PollsButton extends AbstractButton<IProps> {
    override accessibilityLabel = 'chat.tabs.polls';
    override icon = IconPoll;
    override label = 'chat.tabs.polls';

    /**
     * Handles clicking / pressing the button, and opens the polls tab.
     *
     * @private
     * @returns {void}
     */
    override _handleClick() {
        const { dispatch } = this.props;

        dispatch(setFocusedTab(ChatTabs.POLLS));
        dispatch(resetNbUnreadPollsMessages());
        navigate(screen.conference.chatTabs.main);
    }

    /**
     * Draws the button with the unread dot on its top right corner when there are unread polls.
     *
     * @override
     * @returns {React.ReactElement}
     */
    override render() {
        return (
            <View style = { styles.container as ViewStyle }>
                { super.render() }
                {
                    this.props._hasUnreadPolls && this.props.visible !== false
                    && <View
                        pointerEvents = 'none'
                        style = { styles.unreadDot as ViewStyle } />
                }
            </View>
        );
    }
}

/**
 * Maps part of the redux state to the component's props.
 *
 * @param {IReduxState} state - The Redux state.
 * @returns {Object}
 */
function _mapStateToProps(state: IReduxState) {
    return {
        _hasUnreadPolls: getUnreadPollCount(state) > 0,
        visible: !arePollsDisabled(state)
    };
}

export default translate(connect(_mapStateToProps)(PollsButton));
