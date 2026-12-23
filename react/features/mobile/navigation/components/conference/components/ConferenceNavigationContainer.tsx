/* eslint-disable lines-around-comment */

import { NavigationContainer, Theme } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';

import BreakoutRooms
// @ts-ignore
    from '../../../../../breakout-rooms/components/native/BreakoutRooms';
// @ts-ignore
import Chat from '../../../../../chat/components/native/Chat';
// @ts-ignore
import ClosedCaptions from '../../../../../chat/components/native/ClosedCaptions';
import TranscriptionConsentDialog from '../../../../../chat/components/native/TranscriptionConsentDialog';
// @ts-ignore
import Conference from '../../../../../conference/components/native/Conference';
// @ts-ignore
import CarMode from '../../../../../conference/components/native/carmode/CarMode';
// @ts-ignore
import { arePollsDisabled } from '../../../../../conference/functions';
// @ts-ignore
import SharedDocument from '../../../../../etherpad/components/native/SharedDocument';
// @ts-ignore
import GifsMenu from '../../../../../gifs/components/native/GifsMenu';
import AddPeopleDialog
// @ts-ignore
    from '../../../../../invite/components/add-people-dialog/native/AddPeopleDialog';
// @ts-ignore
import ParticipantsPane from '../../../../../participants-pane/components/native/ParticipantsPane';
import AudioExtractionScreen from '../../../../../audio-extraction/components/native/AudioExtractionScreen';
// @ts-ignore
import StartLiveStreamDialog from '../../../../../recording/components/LiveStream/native/StartLiveStreamDialog';
import StartRecordingDialog
// @ts-ignore
    from '../../../../../recording/components/Recording/native/StartRecordingDialog';
import SalesforceLinkDialog
// @ts-ignore
    from '../../../../../salesforce/components/native/SalesforceLinkDialog';
import SecurityDialog
// @ts-ignore
    from '../../../../../security/components/security-dialog/native/SecurityDialog';
import SpeakerStats
// @ts-ignore
    from '../../../../../speaker-stats/components/native/SpeakerStats';
import LanguageSelectorDialog
// @ts-ignore
    from '../../../../../subtitles/components/native/LanguageSelectorDialog';
import { NativePiperTTSProvider } from '../../../../../voice-translation/components/native/NativePiperTTSProvider';
import VoiceTranslationAutoOpen
// @ts-ignore
    from '../../../../../voice-translation/components/native/VoiceTranslationAutoOpen';
import VoiceTranslationPanel
// @ts-ignore
    from '../../../../../voice-translation/components/native/VoiceTranslationPanel';
import ManageVisitorsScreen from '../../../../../webinar/components/native/ManageVisitorsScreen';
import Whiteboard from '../../../../../whiteboard/components/native/Whiteboard';
import VirtualBackgroundScreen from '../../../../virtual-background/components/VirtualBackgroundScreen';
// @ts-ignore
import { screen } from '../../../routes';
import {
    breakoutRoomsScreenOptions,
    carmodeScreenOptions,
    chatScreenOptions,
    audioExtractionScreenOptions,
    conferenceScreenOptions,
    gifsMenuOptions,
    inviteScreenOptions,
    liveStreamScreenOptions,
    lobbyNavigationContainerScreenOptions,
    navigationContainerTheme,
    participantsScreenOptions,
    recordingScreenOptions,
    salesforceScreenOptions,
    securityScreenOptions,
    settingsNavigationContainerScreenOptions,
    sharedDocumentScreenOptions,
    speakerStatsScreenOptions,
    subtitlesScreenOptions,
    virtualBackgroundScreenOptions,
    whiteboardScreenOptions
    // @ts-ignore
} from '../../../screenOptions';
// @ts-ignore
import ChatNavigator from '../../chat/components/ChatNavigator';
// @ts-ignore
import LobbyNavigationContainer from '../../lobby/components/LobbyNavigationContainer';
// @ts-ignore
import SettingsNavigationContainer from '../../settings/components/SettingsNavigationContainer';
import {
    conferenceNavigationRef
    // @ts-ignore
} from '../ConferenceNavigationContainerRef';


const ConferenceStack = createStackNavigator();


const ConferenceNavigationContainer = () => {
    const isPollsDisabled = useSelector(arePollsDisabled);
    const { t } = useTranslation();

    return (
        <>
            <NativePiperTTSProvider>
                <NavigationContainer
                    independent = { true }
                    ref = { conferenceNavigationRef }
                    theme = { navigationContainerTheme as Theme }>
                    <ConferenceStack.Navigator
                        screenOptions = {{
                            presentation: 'modal'
                        }}>
                        <ConferenceStack.Screen
                            component = { Conference }
                            name = { screen.conference.main }
                            options = { conferenceScreenOptions } />
                        {/* The in-call chat, opened by the message button and by private messages. */}
                        <ConferenceStack.Screen
                            component = { Chat }
                            name = { screen.conference.chat }
                            options = {{
                                ...chatScreenOptions,
                                title: t('chat.title')
                            }} />
                        {/* Polls, a screen of its own with a name distinct from the chat's. */}
                        {
                            !isPollsDisabled
                            && <ConferenceStack.Screen
                                component = { ChatNavigator }
                                name = { screen.conference.chatTabs.main }
                                options = {{
                                    ...chatScreenOptions,
                                    title: t('chat.tabs.polls')
                                }} />
                        }
                        <ConferenceStack.Screen
                            component = { ParticipantsPane }
                            name = { screen.conference.participants }
                            options = {{
                                ...participantsScreenOptions,
                                title: t('participantsPane.title')
                            }} />
                        <ConferenceStack.Screen
                            component = { ManageVisitorsScreen }
                            name = { screen.conference.audience }
                            options = {{
                                ...participantsScreenOptions,
                                title: t('webinar.manageVisitorsTitle')
                            }} />
                        <ConferenceStack.Screen
                            component = { SecurityDialog }
                            name = { screen.conference.security }
                            options = {{
                                ...securityScreenOptions,
                                title: t('security.title')
                            }} />
                        <ConferenceStack.Screen
                            component = { StartRecordingDialog }
                            name = { screen.conference.recording }
                            options = {{
                                ...recordingScreenOptions,
                                title: t('recording.title')
                            }} />
                        <ConferenceStack.Screen
                            component = { StartLiveStreamDialog }
                            name = { screen.conference.liveStream }
                            options = {{
                                ...liveStreamScreenOptions,
                                title: t('liveStreaming.title')
                            }} />
                        <ConferenceStack.Screen
                            component = { AudioExtractionScreen }
                            name = { screen.conference.audioExtraction }
                            options = {{
                                ...audioExtractionScreenOptions,
                                title: 'Audio Extraction'
                            }} />
                        <ConferenceStack.Screen
                            component = { ClosedCaptions }
                            name = { screen.conference.liveCaptions }
                            options = {{
                                ...subtitlesScreenOptions,
                                title: t('liveCaptionsPanel.title')
                            }} />
                        <ConferenceStack.Screen
                            component = { SpeakerStats }
                            name = { screen.conference.speakerStats }
                            options = {{
                                ...speakerStatsScreenOptions,
                                title: t('speakerStats.speakerStats')
                            }} />
                        <ConferenceStack.Screen
                            component = { SalesforceLinkDialog }
                            name = { screen.conference.salesforce }
                            options = {{
                                ...salesforceScreenOptions,
                                title: t('notify.linkToSalesforce')
                            }} />
                        <ConferenceStack.Screen
                            component = { GifsMenu }
                            name = { screen.conference.gifsMenu }
                            options = {{
                                ...gifsMenuOptions,
                                title: t('notify.gifsMenu')
                            }} />
                        <ConferenceStack.Screen
                            component = { LobbyNavigationContainer }
                            name = { screen.lobby.root }
                            options = {{
                                ...lobbyNavigationContainerScreenOptions,
                                title: t('lobby.title')
                            }} />
                        <ConferenceStack.Screen
                            component = { AddPeopleDialog }
                            name = { screen.conference.invite }
                            options = {{
                                ...inviteScreenOptions,
                                title: t('addPeople.add')
                            }} />
                        <ConferenceStack.Screen
                            component = { SharedDocument }
                            name = { screen.conference.sharedDocument }
                            options = {{
                                ...sharedDocumentScreenOptions,
                                title: t('documentSharing.title')
                            }} />
                        <ConferenceStack.Screen
                            // @ts-ignore
                            component = { SettingsNavigationContainer }
                            name = { screen.settings.main }
                            options = { settingsNavigationContainerScreenOptions } />
                        <ConferenceStack.Screen
                            // @ts-ignore
                            component = { CarMode }
                            name = { screen.conference.carmode }
                            options = {{
                                ...carmodeScreenOptions,
                                title: t('carmode.labels.title')
                            }} />
                        <ConferenceStack.Screen
                            component = { LanguageSelectorDialog }
                            name = { screen.conference.subtitles }
                            options = {{
                                ...subtitlesScreenOptions,
                                title: t('transcribing.subtitles')
                            }} />
                        <ConferenceStack.Screen
                            component = { VoiceTranslationPanel }
                            name = { screen.conference.voiceTranslation }
                            options = {{
                                ...subtitlesScreenOptions,
                                title: t('voiceTranslation.popupTitle')
                            }} />
                        <ConferenceStack.Screen
                            component = { VirtualBackgroundScreen }
                            name = { screen.conference.virtualBackground }
                            options = {{
                                ...virtualBackgroundScreenOptions,
                                title: t('virtualBackground.title')
                            }} />
                        <ConferenceStack.Screen
                            component = { BreakoutRooms }
                            name = { screen.conference.breakoutRooms }
                            options = {{
                                ...breakoutRoomsScreenOptions,
                                title: t('breakoutRooms.title')
                            }} />
                        <ConferenceStack.Screen
                            // @ts-ignore
                            component = { Whiteboard }
                            name = { screen.conference.whiteboard }
                            options = {{
                                ...whiteboardScreenOptions,
                                title: t('whiteboard.screenTitle')
                            }} />
                    </ConferenceStack.Navigator>
                </NavigationContainer>
                <VoiceTranslationAutoOpen />
            </NativePiperTTSProvider>
            <TranscriptionConsentDialog />
        </>
    );
};

export default ConferenceNavigationContainer;
