import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, TextStyle, TouchableOpacity, ViewStyle } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';

import Icon from '../../../base/icons/components/Icon';
import { IconGroups } from '../../../base/icons/svg';
import { getParticipantCount } from '../../../base/participants/functions';
import BaseTheme from '../../../base/ui/components/BaseTheme.native';
import { openManageVisitors } from '../../actions';
import { canLocalManageVisitors } from '../../functions';

/**
 * The gap between the call name and the count, in dp.
 */
const NAME_GAP = 10;

const styles = {
    container: {
        alignItems: 'center',
        flexDirection: 'row',
        flexShrink: 0,
        marginLeft: NAME_GAP
    },
    count: {
        ...BaseTheme.typography.heading6,
        color: BaseTheme.palette.text01,
        includeFontPadding: false,
        marginLeft: BaseTheme.spacing[1]
    }
};

/**
 * The webinar participant count shown at the right of the call name: the people icon and how many are in the room.
 * Presenters open the audience screen with it; for viewers it only shows the count.
 *
 * @returns {JSX.Element}
 */
export default function WebinarTitleParticipantsCount() {
    const { t } = useTranslation();
    const dispatch = useDispatch();

    // Webinar viewers are in the room, so they count themselves too.
    const count = useSelector(getParticipantCount);
    const canManage = useSelector(canLocalManageVisitors);
    const onPress = useCallback(() => {
        dispatch(openManageVisitors());
    }, []);

    return (
        <TouchableOpacity
            accessibilityLabel = { t('toolbar.accessibilityLabel.participants', { participantsCount: count }) }
            accessibilityRole = { canManage ? 'button' : 'text' }
            disabled = { !canManage }
            hitSlop = { NAME_GAP }
            onPress = { onPress }
            style = { styles.container as ViewStyle }>
            <Icon
                color = { BaseTheme.palette.icon01 }
                size = { 20 }
                src = { IconGroups } />
            <Text style = { styles.count as TextStyle }>{ count }</Text>
        </TouchableOpacity>
    );
}
