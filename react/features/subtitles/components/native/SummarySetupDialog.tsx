/* eslint-disable @typescript-eslint/no-use-before-define, react-native/no-color-literals, react/jsx-no-bind */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BackHandler, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useDispatch, useSelector, useStore } from 'react-redux';

import { IReduxState } from '../../../app/types';
import { hideDialog } from '../../../base/dialog/actions';
import Icon from '../../../base/icons/components/Icon';
import { IconArrowDown, IconArrowUp, IconCloseLarge, IconShareDoc } from '../../../base/icons/svg';
import { isLocalParticipantModerator } from '../../../base/participants/functions';
import { setTranscriptionStartedByCurrentUser } from '../../../chat/actions.any';
import { showNotification } from '../../../notifications/actions';
import { NOTIFICATION_TIMEOUT_TYPE } from '../../../notifications/constants';
import {
    setInterviewConsent,
    setRequestingSubtitles,
    setSummaryCategory,
    setSummaryEnabled
} from '../../actions.any';
import { isLiveTranscriptionActive } from '../../functions.any';
import { buildInterviewConsent, buildSummaryControl } from '../../sessionProtocol';
import {
    getSummaryCategories,
    getSummaryDefaultCategory,
    isSummaryCategory,
    isSummaryFeatureEnabled
} from '../../summary';

/**
 * Caps Dynamic Type / Android font scaling so labels never overflow the fixed-width card.
 */
const MAX_FONT_SCALE = 1.2;

function sendSummaryMessage(state: IReduxState, payload: object) {
    const conference = state['features/base/conference'].conference;

    try {
        conference?.sendEndpointMessage?.('', payload);
    } catch (error) {
        // The room transport below is the compatibility fallback.
    }

    try {
        conference?.sendMessage?.({ ...payload }, '', false);
    } catch (error) {
        // A disconnected transport must not crash the call UI.
    }
}

export default function SummarySetupDialog() {
    const dispatch = useDispatch();
    const store = useStore();
    const { t } = useTranslation();
    const subtitles = useSelector((state: IReduxState) => state['features/subtitles']);
    const config = useSelector((state: IReduxState) => state['features/base/config']);
    const [ enabled, setEnabled ] = useState(subtitles._summaryStateSynchronized
        ? Boolean(subtitles._summaryEnabled)
        : Boolean(config.aiSummary?.defaultEnabled));
    const [ category, setCategory ] = useState(subtitles._summaryCategory || getSummaryDefaultCategory(config));
    const [ consent, setConsent ] = useState(Boolean(subtitles._interviewConsent));
    const [ categoryOpen, setCategoryOpen ] = useState(false);
    const submitting = useRef(false);
    const categories = useMemo(() => getSummaryCategories(config), [ config.summaryCategories ]);
    const previous = Boolean(subtitles._summaryEnabled);
    const currentCategory = subtitles._summaryCategory || getSummaryDefaultCategory(config);
    const requiresConsent = category === 'interview' && Boolean(config.interviewTelemetry?.requireConsent);
    const canUseSummary = isLocalParticipantModerator(store.getState() as IReduxState)
        && isSummaryFeatureEnabled(config);
    const changed = enabled !== previous
        || category !== currentCategory
        || (requiresConsent && consent !== Boolean(subtitles._interviewConsent));
    const submitEnabled = previous ? !enabled || changed : enabled;
    const submitLabel = previous && !enabled
        ? 'summarySetup.actions.stop'
        : previous ? 'summarySetup.actions.save' : 'summarySetup.actions.start';

    useEffect(() => {
        const sub = BackHandler.addEventListener('hardwareBackPress', () => {
            dispatch(hideDialog('SummarySetupDialog'));

            return true;
        });

        return () => sub.remove();
    }, [ dispatch ]);

    if (!canUseSummary) {
        return null;
    }

    const close = () => dispatch(hideDialog('SummarySetupDialog'));
    const submit = () => {
        if (submitting.current || !submitEnabled || !isLocalParticipantModerator(store.getState() as IReduxState)) {
            return;
        }

        if (!isSummaryCategory(config, category) || !isSummaryFeatureEnabled(config)) {
            return;
        }

        submitting.current = true;
        const before = store.getState() as IReduxState;
        const wasEnabled = Boolean(before['features/subtitles']._summaryEnabled);

        dispatch(setSummaryEnabled(enabled));

        let state = store.getState() as IReduxState;
        const actuallyEnabled = Boolean(state['features/subtitles']._summaryEnabled);

        // A quota/entitlement middleware may reject the enable action. Do not start transcription or announce a
        // state which the store did not accept.
        if (enabled && !actuallyEnabled) {
            submitting.current = false;

            return;
        }

        if (actuallyEnabled) {
            dispatch(setSummaryCategory(category));

            if (!isLiveTranscriptionActive(state)) {
                dispatch(setTranscriptionStartedByCurrentUser(true));
                dispatch(setRequestingSubtitles(true, false, state['features/subtitles']._language));
            }
        } else {
            dispatch(setSummaryCategory(null));
        }

        state = store.getState() as IReduxState;
        const acceptedCategory = state['features/subtitles']._summaryCategory || category;
        const categoryChanged = acceptedCategory !== before['features/subtitles']._summaryCategory;
        const stateChanged = wasEnabled !== actuallyEnabled;

        if (actuallyEnabled && (stateChanged || categoryChanged)) {
            sendSummaryMessage(state, buildSummaryControl(true, acceptedCategory));
        } else if (!actuallyEnabled && (stateChanged || wasEnabled)) {
            sendSummaryMessage(state, buildSummaryControl(false, ''));
        }

        if (actuallyEnabled && category === 'interview') {
            dispatch(setInterviewConsent(consent));
            sendSummaryMessage(store.getState() as IReduxState, buildInterviewConsent(consent));
        }

        dispatch(showNotification({
            descriptionKey: actuallyEnabled
                ? wasEnabled ? 'summarySetup.notifications.saved' : 'summarySetup.notifications.enabled'
                : 'summarySetup.notifications.disabled'
        }, NOTIFICATION_TIMEOUT_TYPE.SHORT));
        submitting.current = false;
        close();
    };

    return (<Modal
        animationType = 'fade'
        onRequestClose = { close }
        transparent = { true }
        visible = { true }>
        <View style = { styles.backdrop }>
            <View
                accessibilityViewIsModal = { true }
                style = { styles.card }
                testID = 'summary-setup-dialog'>
                <View style = { styles.header }>
                    <View style = { styles.titleRow }>
                        <View style = { styles.iconContainer }>
                            <Icon
                                color = '#FFFFFF'
                                size = { 16 }
                                src = { IconShareDoc } />
                        </View>
                        <Text
                            maxFontSizeMultiplier = { MAX_FONT_SCALE }
                            numberOfLines = { 2 }
                            style = { styles.title }
                            textBreakStrategy = 'simple'>{ t(previous ? 'summarySetup.settingsTitle' : 'summarySetup.title') }</Text>
                    </View>
                    <Pressable
                        accessibilityLabel = { t('dialog.close', { defaultValue: 'Close' }) }
                        accessibilityRole = 'button'
                        hitSlop = { 12 }
                        onPress = { close }>
                        <Icon
                            color = '#4B5563'
                            size = { 22 }
                            src = { IconCloseLarge } />
                    </Pressable>
                </View>
                <ScrollView
                    bounces = { false }
                    contentContainerStyle = { styles.content }
                    showsVerticalScrollIndicator = { false }>
                    <Text
                        maxFontSizeMultiplier = { MAX_FONT_SCALE }
                        style = { styles.description }
                        textBreakStrategy = 'simple'>{ t('summarySetup.description') }</Text>
                    <View style = { styles.row }>
                        <Text
                            maxFontSizeMultiplier = { MAX_FONT_SCALE }
                            style = { styles.rowLabel }
                            textBreakStrategy = 'simple'>{ t('summarySetup.toggleLabel') }</Text>
                        <Switch
                            accessibilityLabel = { t('summarySetup.toggleLabel') }
                            accessibilityRole = 'switch'
                            ios_backgroundColor = '#554D4D'
                            onValueChange = { setEnabled }
                            testID = 'summary-setup-enabled'
                            thumbColor = '#FFFFFF'
                            trackColor = {{ false: '#554D4D', true: '#EE4136' }}
                            value = { enabled } />
                    </View>
                    <Text
                        maxFontSizeMultiplier = { MAX_FONT_SCALE }
                        style = { styles.label }
                        textBreakStrategy = 'simple'>{ t('summarySetup.templateLabel') }</Text>
                    <Pressable
                        accessibilityLabel = { t('summarySetup.templateLabel') }
                        accessibilityRole = 'button'
                        accessibilityState = {{ expanded: categoryOpen }}
                        onPress = { () => setCategoryOpen(open => !open) }
                        style = { styles.selector }>
                        <Text
                            maxFontSizeMultiplier = { MAX_FONT_SCALE }
                            numberOfLines = { 1 }
                            style = { styles.selectorText }>{ t(`summarySetup.categories.${category}`, { defaultValue: category }) }</Text>
                        <Icon
                            color = '#4B5563'
                            size = { 18 }
                            src = { categoryOpen ? IconArrowUp : IconArrowDown } />
                    </Pressable>
                    {categoryOpen && <View style = { styles.options }>
                        {categories.map(value => (<Pressable
                            accessibilityLabel = { t(`summarySetup.categories.${value}`, { defaultValue: value }) }
                            accessibilityRole = 'radio'
                            accessibilityState = {{ selected: category === value }}
                            key = { value }
                            onPress = { () => {
                                setCategory(value);
                                setCategoryOpen(false);
                            } }
                            style = { [ styles.option, category === value && styles.selectedOption ] }>
                            <Text
                                maxFontSizeMultiplier = { MAX_FONT_SCALE }
                                style = { [ styles.optionText, category === value && styles.selectedText ] }>
                                { t(`summarySetup.categories.${value}`, { defaultValue: value }) }
                            </Text>
                        </Pressable>))}
                    </View>}
                    {requiresConsent && <View style = { styles.row }>
                        <Text
                            maxFontSizeMultiplier = { MAX_FONT_SCALE }
                            style = { styles.rowLabel }
                            textBreakStrategy = 'simple'>{ t('summarySetup.interviewConsent') }</Text>
                        <Switch
                            accessibilityLabel = { t('summarySetup.interviewConsent') }
                            ios_backgroundColor = '#554D4D'
                            onValueChange = { setConsent }
                            thumbColor = '#FFFFFF'
                            trackColor = {{ false: '#554D4D', true: '#EE4136' }}
                            value = { consent } />
                    </View>}
                    <View style = { styles.actions }>
                        <Pressable
                            accessibilityLabel = { t('dialog.Cancel') }
                            accessibilityRole = 'button'
                            onPress = { close }
                            style = { ({ pressed }) => [ styles.button, styles.cancelButton, pressed && styles.pressed ] }
                            testID = 'summary-setup-cancel'>
                            <Text
                                maxFontSizeMultiplier = { MAX_FONT_SCALE }
                                numberOfLines = { 1 }
                                style = { [ styles.buttonText, styles.cancelText ] }>{ t('dialog.Cancel') }</Text>
                        </Pressable>
                        <Pressable
                            accessibilityLabel = { t(submitLabel) }
                            accessibilityRole = 'button'
                            accessibilityState = {{ disabled: !submitEnabled }}
                            disabled = { !submitEnabled }
                            onPress = { submit }
                            style = { ({ pressed }) => [
                                styles.button,
                                styles.submitButton,
                                previous && !enabled && styles.stopButton,
                                !submitEnabled && styles.disabledButton,
                                pressed && styles.pressed
                            ] }
                            testID = 'summary-setup-submit'>
                            <Text
                                adjustsFontSizeToFit = { true }
                                maxFontSizeMultiplier = { MAX_FONT_SCALE }
                                minimumFontScale = { 0.8 }
                                numberOfLines = { 1 }
                                style = { [ styles.buttonText, styles.submitText ] }>{ t(submitLabel) }</Text>
                        </Pressable>
                    </View>
                </ScrollView>
            </View>
        </View>
    </Modal>);
}

const styles = StyleSheet.create({
    actions: { flexDirection: 'row', gap: 11, marginTop: 20 },
    backdrop: { alignItems: 'center', backgroundColor: 'rgba(0,0,0,.65)', flex: 1, justifyContent: 'center', padding: 24 },
    button: { alignItems: 'center', borderRadius: 12, flex: 1, justifyContent: 'center', minHeight: 44, paddingHorizontal: 12 },
    buttonText: { fontSize: 18, fontWeight: '500', textAlign: 'center' },
    cancelButton: { backgroundColor: '#FFFFFF', borderColor: '#D0D5DD', borderWidth: 1 },
    cancelText: { color: '#101828' },
    card: { backgroundColor: '#FFFFFF', borderRadius: 20, maxHeight: '90%', maxWidth: 440, overflow: 'hidden', paddingBottom: 21, paddingHorizontal: 21, paddingTop: 28, width: '100%' },
    content: { paddingBottom: 2 },
    description: { color: '#6B7280', fontSize: 15, lineHeight: 19, marginBottom: 20 },
    disabledButton: { backgroundColor: '#F2A8A1' },
    header: { alignItems: 'center', flexDirection: 'row', marginBottom: 20 },
    iconContainer: { alignItems: 'center', backgroundColor: '#E04A3A', borderRadius: 7, height: 28, justifyContent: 'center', width: 28 },
    label: { color: '#101828', fontSize: 16, fontWeight: '600', lineHeight: 21, marginBottom: 10 },
    option: { justifyContent: 'center', minHeight: 44, paddingHorizontal: 15 },
    optionText: { color: '#101828', fontSize: 17, lineHeight: 22 },
    options: { backgroundColor: '#FFFFFF', borderColor: '#D0D5DD', borderRadius: 12, borderWidth: 1, marginTop: 6, overflow: 'hidden' },
    pressed: { opacity: 0.8 },
    row: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
    rowLabel: { color: '#101828', flex: 1, fontSize: 17, fontWeight: '500', lineHeight: 21, marginRight: 16 },
    selectedOption: { backgroundColor: '#F2F2F3' },
    selectedText: { color: '#EE4136', fontWeight: '600' },
    selector: { alignItems: 'center', backgroundColor: '#F2F2F3', borderColor: '#D0D5DD', borderRadius: 13, borderWidth: 1, flexDirection: 'row', justifyContent: 'space-between', minHeight: 44, paddingLeft: 15, paddingRight: 17 },
    selectorText: { color: '#101828', flex: 1, fontSize: 17, lineHeight: 22, marginRight: 12 },
    stopButton: { backgroundColor: '#D92D20' },
    submitButton: { backgroundColor: '#EE4136' },
    submitText: { color: '#FFFFFF' },
    title: { color: '#101828', flex: 1, fontSize: 21, fontWeight: '700', lineHeight: 26, marginLeft: 11 },
    titleRow: { alignItems: 'center', flex: 1, flexDirection: 'row', marginRight: 12 }
});
