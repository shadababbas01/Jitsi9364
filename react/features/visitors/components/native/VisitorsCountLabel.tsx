import React from 'react';
import { Text, TextStyle, View, ViewStyle } from 'react-native';
import { useSelector } from 'react-redux';

import Icon from '../../../base/icons/components/Icon';
import { IconUsers } from '../../../base/icons/svg';
import conferenceStyles from '../../../conference/components/native/styles';
import participantsStyles from '../../../participants-pane/components/native/styles';
import { isWorkshopWebinarEnabled } from '../../../webinar/functions';
import { getVisitorsCount, getVisitorsShortText } from '../../functions';

const styles = {
    wideBadge: {
        minWidth: 16,
        paddingHorizontal: 4,
        width: undefined
    }
};

/**
 * Shows how many visitors there are, drawn exactly like the participants button of the side toolbar: the same
 * round button with the people icon and the same red count badge.
 *
 * @returns {JSX.Element|null}
 */
const VisitorsCountLabel = () => {
    const visitorsCount = useSelector(getVisitorsCount);

    // A webinar shows its participant count in the bottom toolbar instead.
    const isWebinar = useSelector(isWorkshopWebinarEnabled);

    if (visitorsCount <= 0 || isWebinar) {
        return null;
    }

    const { iconStyle, style } = conferenceStyles.sideToolbarButton;
    const countText = getVisitorsShortText(visitorsCount);

    // The badge is a 16dp circle for one or two digits and grows into a pill for longer counts such as "1.2 K".
    const badgeStyle = countText.length > 2
        ? [ participantsStyles.participantsBadge, styles.wideBadge ]
        : participantsStyles.participantsBadge;

    return (
        <View style = { participantsStyles.participantsButtonBadge as ViewStyle }>
            <View style = { style as ViewStyle }>
                <Icon
                    color = { iconStyle.color }
                    size = { iconStyle.fontSize }
                    src = { IconUsers } />
            </View>
            <View style = { badgeStyle as ViewStyle }>
                <Text style = { participantsStyles.participantsBadgeText as TextStyle }>
                    { countText }
                </Text>
            </View>
        </View>
    );
};

export default VisitorsCountLabel;
