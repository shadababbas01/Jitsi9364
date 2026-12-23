import React, { useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, Text, TextStyle, TouchableOpacity, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';

import { hideDialog } from '../../../base/dialog/actions';
import { raiseHand } from '../../../base/participants/actions';
import { isWorkshopWebinarEnabled } from '../../../webinar/functions';

import styles, { JOIN_SHEET_MAX_FONT_SCALE } from './styles';

/**
 * The longest a button label may wrap before it is cut short with an ellipsis.
 */
const BUTTON_LABEL_MAX_LINES = 2;

/**
 * The join prompt shown to visitors, built on the host app's popup design: a sheet at the bottom with a handle, a
 * bold title, a short description and two equally wide buttons, cancel on the left and the brand action on the right.
 *
 * Texts use the "simple" line breaking on Android: the default one can cut the last character of a short bold label
 * on some devices, which is how "OK" lost its "K".
 *
 * @returns {JSX.Element}
 */
export default function JoinMeetingDialog() {
    const { t } = useTranslation();
    const dispatch = useDispatch();
    const isWebinar = useSelector(isWorkshopWebinarEnabled);
    const hasActed = useRef(false);

    // Closed through redux, not local state, so that the prompt can be opened again later in the same meeting,
    // e.g. when a webinar goes live.
    const closeDialog = useCallback(() => {
        dispatch(hideDialog('JoinMeetingDialog', JoinMeetingDialog));
    }, []);

    // Raises the hand at most once, however quickly the button is tapped again.
    const onRaiseHand = useCallback(() => {
        if (hasActed.current) {
            return;
        }
        hasActed.current = true;
        dispatch(raiseHand(true));
        dispatch(hideDialog('JoinMeetingDialog', JoinMeetingDialog));
    }, []);

    const description = isWebinar
        ? `${t('webinar.joinAsViewer')} ${t('webinar.joinRaiseHandHint')}`
        : `${t('visitors.joinMeeting.description')} ${t('visitors.joinMeeting.wishToSpeak')}`;

    return (
        <Modal
            animationType = 'slide'
            onRequestClose = { closeDialog }
            statusBarTranslucent = { true }
            transparent = { true }
            visible = { true }>
            <Pressable
                accessible = { false }
                onPress = { closeDialog }
                style = { styles.joinSheetBackdrop as ViewStyle }>
                <Pressable accessible = { false }>
                    <SafeAreaView
                        edges = { [ 'bottom' ] }
                        style = { styles.joinSheet as ViewStyle }>
                        <View
                            accessibilityElementsHidden = { true }
                            importantForAccessibility = 'no-hide-descendants'
                            style = { styles.joinSheetHandle as ViewStyle } />
                        <Text
                            accessibilityRole = 'header'
                            maxFontSizeMultiplier = { JOIN_SHEET_MAX_FONT_SCALE }
                            style = { styles.joinSheetTitle as TextStyle }
                            textBreakStrategy = 'simple'>
                            { t('visitors.joinMeeting.title') }
                        </Text>
                        <Text
                            maxFontSizeMultiplier = { JOIN_SHEET_MAX_FONT_SCALE }
                            style = { styles.joinSheetDescription as TextStyle }
                            textBreakStrategy = 'simple'>
                            { description }
                        </Text>
                        <View style = { styles.joinSheetButtons as ViewStyle }>
                            <TouchableOpacity
                                accessibilityRole = 'button'
                                onPress = { closeDialog }
                                style = { [ styles.joinSheetButton, styles.joinSheetButtonSecondary ] as ViewStyle[] }>
                                <Text
                                    ellipsizeMode = 'tail'
                                    maxFontSizeMultiplier = { JOIN_SHEET_MAX_FONT_SCALE }
                                    numberOfLines = { BUTTON_LABEL_MAX_LINES }
                                    style = { styles.joinSheetButtonSecondaryText as TextStyle }
                                    textBreakStrategy = 'simple'>
                                    { t('dialog.Ok') }
                                </Text>
                            </TouchableOpacity>
                            <View style = { styles.joinSheetButtonGap } />
                            <TouchableOpacity
                                accessibilityRole = 'button'
                                onPress = { onRaiseHand }
                                style = { [ styles.joinSheetButton, styles.joinSheetButtonPrimary ] as ViewStyle[] }>
                                <Text
                                    ellipsizeMode = 'tail'
                                    maxFontSizeMultiplier = { JOIN_SHEET_MAX_FONT_SCALE }
                                    numberOfLines = { BUTTON_LABEL_MAX_LINES }
                                    style = { styles.joinSheetButtonPrimaryText as TextStyle }
                                    textBreakStrategy = 'simple'>
                                    { t('visitors.joinMeeting.raiseHand') }
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </SafeAreaView>
                </Pressable>
            </Pressable>
        </Modal>
    );
}
