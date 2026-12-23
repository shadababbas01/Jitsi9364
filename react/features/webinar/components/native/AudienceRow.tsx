import React, { memo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, TextStyle, TouchableOpacity, View, ViewStyle } from 'react-native';

import Avatar from '../../../base/avatar/components/Avatar';
import Icon from '../../../base/icons/components/Icon';
import { IconMic, IconMicSlash, IconRaiseHand, IconUserDeleted, IconVolumeUp } from '../../../base/icons/svg';
import BaseTheme from '../../../base/ui/components/BaseTheme.native';
import { WEBINAR_VISITOR_FALLBACK_NAME_KEY } from '../../constants';
import { IWebinarAudienceRow } from '../../functions';

import styles, { WEBINAR_STATUS_COLORS } from './styles';

interface IProps {

    /**
     * Whether the local participant may act on the row now (holds the moderator role).
     */
    canAct: boolean;

    /**
     * Grants or revokes the viewer's microphone.
     */
    onMicToggle: (id: string, allow: boolean) => void;

    /**
     * Promotes the viewer to presenter.
     */
    onPromote: (id: string) => void;

    /**
     * Removes the viewer from the session.
     */
    onRemove: (id: string) => void;

    /**
     * The row data.
     */
    row: IWebinarAudienceRow;
}

const ICON_SIZE = 22;

/**
 * Returns the status line of a row: raised hand wins over speaking, which wins over a granted microphone.
 *
 * @param {IWebinarAudienceRow} row - The row.
 * @returns {Object|undefined}
 */
function _getStatus(row: IWebinarAudienceRow) {
    if (row.hasRaisedHand) {
        return { color: WEBINAR_STATUS_COLORS.raised, icon: IconRaiseHand, labelKey: 'webinar.raisedHand' };
    }
    if (row.isSpeaking) {
        return { color: WEBINAR_STATUS_COLORS.live, icon: IconVolumeUp, labelKey: 'webinar.speakingNow' };
    }
    if (row.hasAudioAccess) {
        return { color: WEBINAR_STATUS_COLORS.live, icon: IconMic, labelKey: 'webinar.audioLive' };
    }
}

/**
 * One audience member in the "Manage Visitors" screen.
 *
 * @param {IProps} props - The component's props.
 * @returns {JSX.Element}
 */
function AudienceRow({ canAct, onMicToggle, onPromote, onRemove, row }: IProps) {
    const { t } = useTranslation();
    const name = row.name || t(WEBINAR_VISITOR_FALLBACK_NAME_KEY);
    const status = _getStatus(row);
    const dotColor = row.hasRaisedHand ? WEBINAR_STATUS_COLORS.raised
        : row.hasAudioAccess ? WEBINAR_STATUS_COLORS.live : undefined;
    const micLabel = t(row.hasAudioAccess ? 'webinar.revokeAudio' : 'webinar.allowAudio', { name });

    const handleRemove = useCallback(() => onRemove(row.id), [ onRemove, row.id ]);
    const handleMicToggle = useCallback(
        () => onMicToggle(row.id, !row.hasAudioAccess), [ onMicToggle, row.id, row.hasAudioAccess ]);
    const handlePromote = useCallback(() => onPromote(row.id), [ onPromote, row.id ]);

    return (
        <View style = { styles.row as ViewStyle }>
            <View style = { styles.avatarContainer }>
                <Avatar
                    displayName = { name }
                    participantId = { row.id }
                    size = { 36 } />
                { dotColor && <View style = { [ styles.statusDot, { backgroundColor: dotColor } ] as ViewStyle[] } /> }
            </View>
            <View style = { styles.rowInfo }>
                <Text
                    numberOfLines = { 1 }
                    style = { styles.rowName as TextStyle }>
                    { name }
                </Text>
                { status && (
                    <View style = { styles.rowStatus as ViewStyle }>
                        <Icon
                            color = { status.color }
                            size = { 14 }
                            src = { status.icon } />
                        <Text style = { [ styles.rowStatusText, { color: status.color } ] as TextStyle[] }>
                            { t(status.labelKey) }
                        </Text>
                    </View>
                ) }
            </View>
            <View style = { styles.rowActions as ViewStyle }>
                <TouchableOpacity
                    accessibilityLabel = { t('webinar.removeVisitor', { name }) }
                    accessibilityRole = 'button'
                    accessibilityState = {{ disabled: !canAct }}
                    disabled = { !canAct }
                    onPress = { handleRemove }
                    style = { styles.actionButton as ViewStyle }>
                    <Icon
                        color = { WEBINAR_STATUS_COLORS.danger }
                        size = { ICON_SIZE }
                        src = { IconUserDeleted } />
                </TouchableOpacity>
                <TouchableOpacity
                    accessibilityLabel = { micLabel }
                    accessibilityRole = 'button'
                    accessibilityState = {{ checked: row.hasAudioAccess, disabled: !canAct }}
                    disabled = { !canAct }
                    onPress = { handleMicToggle }
                    style = { styles.actionButton as ViewStyle }>
                    <Icon
                        color = { row.hasAudioAccess ? WEBINAR_STATUS_COLORS.live : BaseTheme.palette.icon01 }
                        size = { ICON_SIZE }
                        src = { row.hasAudioAccess ? IconMicSlash : IconMic } />
                </TouchableOpacity>
                <TouchableOpacity
                    accessibilityLabel = { t('webinar.promoteTooltip', { name }) }
                    accessibilityRole = 'button'
                    accessibilityState = {{ disabled: !canAct }}
                    disabled = { !canAct }
                    onPress = { handlePromote }
                    style = { styles.promoteButton as ViewStyle }>
                    <Text style = { styles.promoteButtonText as TextStyle }>
                        { t('webinar.promoteShort') }
                    </Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

export default memo<IProps>(AudienceRow);
