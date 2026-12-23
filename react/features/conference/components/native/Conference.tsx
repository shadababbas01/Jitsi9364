import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback } from 'react';
import {
    BackHandler,
    DeviceEventEmitter,
    LayoutChangeEvent,
    NativeEventEmitter,
    NativeModules,
    Platform,
    View,
    ViewStyle
} from 'react-native';
import Orientation from 'react-native-orientation-locker';
import { heightPercentageToDP as hp } from 'react-native-responsive-screen';
import { Edge, EdgeInsets, SafeAreaView, withSafeAreaInsets } from 'react-native-safe-area-context';
import { connect, useDispatch } from 'react-redux';

import { appNavigate } from '../../../app/actions.native';
import { IReduxState, IStore } from '../../../app/types';
import Avatar from '../../../base/avatar/components/Avatar';
import { CONFERENCE_BLURRED, CONFERENCE_FOCUSED } from '../../../base/conference/actionTypes';
import { setConnectionStatus } from '../../../base/conference/actions.any';
import { getConferenceName } from '../../../base/conference/functions';
import {
    getLocalParticipant,
    getParticipantCountRemoteOnly,
    getParticipants,
    getRemoteParticipants,
    isScreenShareParticipant
} from '../../../base/participants/functions';
import Container from '../../../base/react/components/native/Container';
import LoadingIndicator from '../../../base/react/components/native/LoadingIndicator';
import TintedView from '../../../base/react/components/native/TintedView';
import {
    ASPECT_RATIO_NARROW,
    ASPECT_RATIO_WIDE
} from '../../../base/responsive-ui/constants';
import { updateSettings } from '../../../base/settings/actions';
import { getHideSelfView } from '../../../base/settings/functions.any';
import { StyleType } from '../../../base/styles/functions.any';
import TestConnectionInfo from '../../../base/testing/components/TestConnectionInfo';
import { isCalendarEnabled } from '../../../calendar-sync/functions.native';
import TranscriptionConsentDialog from '../../../chat/components/native/TranscriptionConsentDialog';
import { getNativeChatUnreadStatus } from '../../../chat/unreadMessages';
import BrandingImageBackground from '../../../dynamic-branding/components/native/BrandingImageBackground';
import Filmstrip from '../../../filmstrip/components/native/Filmstrip';
import FloatingLocalThumbnail from '../../../filmstrip/components/native/FloatingLocalThumbnail';
import TileView from '../../../filmstrip/components/native/TileView';
import { FILMSTRIP_SIZE } from '../../../filmstrip/constants';
import { isFilmstripVisible } from '../../../filmstrip/functions.native';
import { setCalleeInfoVisible } from '../../../invite/actions.any';
import CalleeInfoContainer from '../../../invite/components/callee-info/CalleeInfoContainer';
import LargeVideo from '../../../large-video/components/LargeVideo.native';
import LiveTranslationPanel from '../../../live-translation/components/native/LiveTranslationPanel';
import { getLiveTranslationPanelWidth } from '../../../live-translation/functions.any';
import { getIsLobbyVisible } from '../../../lobby/functions';
import { navigate } from '../../../mobile/navigation/components/conference/ConferenceNavigationContainerRef';
import { screen } from '../../../mobile/navigation/routes';
import { isPipEnabled, setPictureInPictureEnabled } from '../../../mobile/picture-in-picture/functions';
import { setS2SV2Theme } from '../../../s2s-v2/actions';
import S2SV2PanelButton from '../../../s2s-v2/components/native/S2SV2PanelButton';
import S2SV2TranslationPanel from '../../../s2s-v2/components/native/S2SV2TranslationPanel';
import { getS2SV2PanelWidth, isS2SV2Active } from '../../../s2s-v2/functions';
import Captions from '../../../subtitles/components/native/Captions';
import LiveCaptionsPanel from '../../../subtitles/components/native/LiveCaptionsPanel';
import { getCaptionsPanelWidth } from '../../../subtitles/functions.any';
import { setToolboxVisible } from '../../../toolbox/actions.native';
import Toolbox from '../../../toolbox/components/native/Toolbox';
import { isToolboxVisible } from '../../../toolbox/functions.native';
import { setTileView } from '../../../video-layout/actions.any';
import VisitorsQueue from '../../../visitors/components/native/VisitorsQueue';
import { showVisitorsQueue } from '../../../visitors/functions';
import webinarStyles from '../../../webinar/components/native/styles';
import { isWorkshopVisitor } from '../../../webinar/functions';
import {
    AbstractConference,
    type AbstractProps,
    abstractMapStateToProps
} from '../AbstractConference';
import { isConnecting } from '../functions.native';

import AlwaysOnLabels from './AlwaysOnLabels';
// @ts-ignore
import Attendees from './Attendees';
// @ts-ignore
import AudioScreen from './AudioScreen';
// @ts-ignore
import CalleeDetails from './CalleeDetails';
// @ts-ignore
import CustomisedToolBox from './CustomisedToolBox';
import ExpandedLabelPopup from './ExpandedLabelPopup';
import LonelyMeetingExperience from './LonelyMeetingExperience';
import SideToolbar from './SideToolbar';
import TitleBar from './TitleBar';
// @ts-ignore
import UpperTextContainer from './UpperTextContainer';
import { EXPANDED_LABEL_TIMEOUT } from './constants';
import styles from './styles';

const { AudioMode, JSCommunicateComponent, OpenMelpChat, OpenMelpModule } = NativeModules;
const DOUBLE_PRESS_DELAY = 300;

/**
 * The type of the React {@code Component} props of {@link Conference}.
 */
interface IProps extends AbstractProps {

    /**
     * Application's aspect ratio.
     */
    _aspectRatio: Symbol;

    /**
     * Whether the audio only is enabled or not.
     */
    _audioOnlyEnabled: boolean;

    /**
     * Branding styles for conference.
     */
    _brandingStyles: StyleType;

    /**
     * Whether the calendar feature is enabled or not.
     */
    _calendarEnabled: boolean;

    /**
     * Whether the callee overlay is currently visible.
     */
    _calleeInfoVisible: boolean;

    /**
     * Whether the car mode is active or not.
     */
    _carMode: boolean;

    /**
     * The indicator which determines that we are still connecting to the
     * conference which includes establishing the XMPP connection and then
     * joining the room. If truthy, then an activity/loading indicator will be
     * rendered.
     */
    _connecting: boolean;

    /**
     * Whether the local self-view should be hidden.
     */
    _disableSelfView: boolean;

    /**
     * Set to {@code true} when the filmstrip is currently visible.
     */
    _filmstripVisible: boolean;

    /**
     * Whether a non-screenshare remote participant has joined.
     */
    _hasConnectedRemoteParticipant: boolean;

    /**
     * Whether app is currently in native PiP mode.
     */
    _isNativePipMode: boolean;

    /**
     * Whether a translated session is running.
     */
    _isS2SV2Active: boolean;

    /**
     * The indicator which determines if the participants pane is open.
     */
    _isParticipantsPaneOpen: boolean;

    /**
     * The ID of the participant currently on stage (if any).
     */
    _largeVideoParticipantId: string;

    /**
     * The width the live translation panel takes away from the large video in landscape, or 0 when it is not
     * docked to the side - either it is not open, or the device is in portrait, where it takes no width at all.
     */
    _liveTranslationPanelWidth: number;

    /**
     * The width the live captions (live speech translation) panel takes away from the large video in landscape, or 0
     * when it is not docked to the side.
     */
    _captionsPanelWidth: number;

    /**
     * Local participant's display name.
     */
    _localParticipantDisplayName: string;

    /**
     * Local participant id.
     */
    _localParticipantId?: string;

    /**
     * Native call status mirrored from iOS.
     */
    _nativeCallStatus: string;

    /**
     * Whether Picture-in-Picture is enabled.
     */
    _pictureInPictureEnabled: boolean;

    /**
     * The indicator which determines whether the UI is reduced (to accommodate
     * smaller display areas).
     */
    _reducedUI: boolean;

    /**
     * The width the translated session panel takes away from the large video in landscape, or 0 when it is not
     * docked to the side - either it is not open, or the device is in portrait, where it takes no width at all.
     */
    _s2sV2PanelWidth: number;

    /**
     * Indicates whether the lobby screen should be visible.
     */
    _showLobby: boolean;

    /**
     * Whether the local webinar viewer waits for the session to go live.
     */
    _showWebinarWaiting: boolean;

    /**
     * Indicates whether the car mode is enabled.
     */
    _startCarMode: boolean;

    /**
     * The indicator which determines whether the Toolbox is visible.
     */
    _toolboxVisible: boolean;

    /**
     * The redux {@code dispatch} function.
     */
    dispatch: IStore['dispatch'];

    /**
    * Object containing the safe area insets.
    */
    insets: EdgeInsets;

    /**
     * Default prop for navigating between screen components(React Navigation).
     */
    navigation: any;

    /**
     * Whether this call is a Teams/group call.
     */
    isTeamsCall?: boolean;

    /**
     * Number of remote participants.
     */
    participant?: number;

    /**
     * Map of participants.
     */
    participants?: Map<string, any>;

    /**
     * Room / team name.
     */
    roomName?: string;

    /**
     * Full participants state.
     */
    _participants?: any;
}

type State = {

    /**
     * The label that is currently expanded.
     */
    visibleExpandedLabel?: string;
    connectionStatus: string;
    customToolboxHeight?: number;
    inCallMessage: boolean;
    interval: number;
    showAttendees: boolean;
    speakerOn: boolean;
};

/**
 * The conference page of the mobile (i.e. React Native) application.
 */
class Conference extends AbstractConference<IProps, State> {
    /**
     * Timeout ref.
     */
    _expandedLabelTimeout: any;

    /**
     * Initializes hardwareBackPress subscription.
     */
    _hardwareBackPressSubscription: any;
    _connectionStatusSubscription: any;
    _pipModeSubscription: any;
    _startTimerSubscription: any;
    _stopTimerSubscription: any;
    _viewCallDataSubscription: any;
    _newMessageSubscription: any;
    intervalObj: any;

    /**
     * Last tap timestamp used for double tap detection.
     */
    lastClickTime: number;

    /**
     * Initializes a new Conference instance.
     *
     * @param {Object} props - The read-only properties with which the new
     * instance is to be initialized.
     */
    constructor(props: IProps) {
        super(props);

        this.state = {
            connectionStatus: '',
            customToolboxHeight: hp('32%'),
            inCallMessage: false,
            interval: 0,
            showAttendees: false,
            speakerOn: false,
            visibleExpandedLabel: undefined
        };

        this._expandedLabelTimeout = React.createRef<number>();

        // Bind event handlers so they are only bound once per instance.
        this._onClick = this._onClick.bind(this);
        this._onHardwareBackPress = this._onHardwareBackPress.bind(this);
        this._setToolboxVisible = this._setToolboxVisible.bind(this);
        this._createOnPress = this._createOnPress.bind(this);
        this.secondsToHMS = this.secondsToHMS.bind(this);
        this._setSpeakerState = this._setSpeakerState.bind(this);
        this._startTimer = this._startTimer.bind(this);
        this._stopTimer = this._stopTimer.bind(this);
        this._setMessagestate = this._setMessagestate.bind(this);
        this._connectionStatus = this._connectionStatus.bind(this);
        this._onCustomToolboxLayout = this._onCustomToolboxLayout.bind(this);
        this.showAttendees = this.showAttendees.bind(this);
        this.lastClickTime = 0;
    }

    secondsToHMS(interval: number) {
        const h = Math.floor(interval / 3600);

        if (h > 0) {
            return `${h}:${('0' + Math.floor(interval % 3600 / 60)).slice(-2)}:${('0' + Math.floor(interval % 60)).slice(-2)}`;
        }

        return `${Math.floor(interval / 60)}:${('0' + Math.floor(interval % 60)).slice(-2)}`;
    }

    _onCustomToolboxLayout(event: LayoutChangeEvent) {
        const { height } = event.nativeEvent.layout;

        if (height && Math.abs((this.state.customToolboxHeight || 0) - height) > 1) {
            this.setState({ customToolboxHeight: height });
        }
    }

    _setSpeakerState(speakerOn: boolean) {
        this.setState({ speakerOn });
    }

    _startTimer() {
        if (!this.intervalObj) {
            this.intervalObj = setInterval(() => {
                this.setState({ interval: this.state.interval + 1 });
            }, 1000);
        }
    }

    _stopTimer() {
        if (this.intervalObj) {
            clearInterval(this.intervalObj);
            this.intervalObj = undefined;
        }
    }

    /**
     * Updates the unread status shared by the audio and video call toolbars.
     *
     * @param {unknown} data - The native chat event.
     * @returns {void}
     */
    _setInCallMessage = (data: unknown) => {
        this.setState({ inCallMessage: getNativeChatUnreadStatus(data) });
    };

    showAttendees() {
        const { _participants, participants } = this.props;
        const attendees: string[] = [];

        if (_participants?.local?.email) {
            attendees.push(_participants.local.email);
        }

        if (_participants?.remote) {
            _participants.remote.forEach((participant: any) => {
                if (participant?.email) {
                    attendees.push(participant.email);
                }
            });
        } else if (participants) {
            for (const [, attendee] of participants) {
                if (attendee?.email) {
                    attendees.push(attendee.email);
                }
            }
        }

        if (OpenMelpChat?.showAttendees) {
            OpenMelpChat.showAttendees(attendees);
            return;
        }

        if (NativeModules?.NativeCallsNew?.showAttendees) {
            NativeModules.NativeCallsNew.showAttendees(attendees);
            return;
        }

        NativeModules?.NativeCallsNew?.showAttendeeeees?.();
    }

    _connectionStatus(event: any) {
        const status = typeof event === 'object' ? event?.status : event;

        this.setState({ connectionStatus: status || event || '' });
    }

    _setMessagestate(inCall: boolean) {
        this.setState({ inCallMessage: inCall });
    }

    _syncOrientationMode() {
        const { _audioOnlyEnabled, _carMode } = this.props;

        OpenMelpModule?.isAudioMode?.(_audioOnlyEnabled);

        // Car mode supports both orientations and manages the orientation lock
        // itself, so don't force portrait while it is active.
        if (_audioOnlyEnabled && !_carMode) {
            Orientation.lockToPortrait();
            OpenMelpModule?.IsRotateMode?.(false);
        } else {
            Orientation.unlockAllOrientations();
            OpenMelpModule?.IsRotateMode?.(true);
        }
    }

    /**
     * Implements {@link Component#componentDidMount()}. Invoked immediately
     * after this component is mounted.
     *
     * @inheritdoc
     * @returns {void}
     */
    override componentDidMount() {
        const {
            _audioOnlyEnabled,
            _startCarMode,
            navigation
        } = this.props;
        const connectionStatusEmitter
            = Platform.OS === 'ios' && JSCommunicateComponent
                ? new NativeEventEmitter(JSCommunicateComponent)
                : DeviceEventEmitter;

        this.props.dispatch(updateSettings({
            isNativePipMode: false,
            nativeCallStatus: ''
        } as any));
        this._hardwareBackPressSubscription = BackHandler.addEventListener('hardwareBackPress', this._onHardwareBackPress);
        this._connectionStatusSubscription = connectionStatusEmitter.addListener(
            'connectionStatus', (event: { status?: string; } | string) => {
                const status = typeof event === 'object' ? event.status : event;
                const normalizedStatus = String(status || '').trim().replace(/\.+$/, '').toLowerCase();
                const acceptedStatuses = new Set(['calling', 'ringing', 'connected', 'connecting', 'reconnecting']);

                this.props.dispatch(updateSettings({ nativeCallStatus: status || '' } as any));

                this.setState({ connectionStatus: String(status || event || '') });

                if (acceptedStatuses.has(normalizedStatus)) {
                    this.props.dispatch(setConnectionStatus(normalizedStatus));
                } else if (!normalizedStatus) {
                    this.props.dispatch(setConnectionStatus('clear'));
                }
            });
        this._pipModeSubscription = connectionStatusEmitter.addListener(
            'pictureInPictureModeChanged', (event: { isInPictureInPictureMode?: boolean; } | boolean) => {
                const isInPictureInPictureMode
                    = typeof event === 'boolean'
                        ? event
                        : Boolean(event?.isInPictureInPictureMode);

                this.props.dispatch(updateSettings({ isNativePipMode: isInPictureInPictureMode } as any));
            });
        this._startTimerSubscription = connectionStatusEmitter.addListener('startTimer', this._startTimer);
        this._stopTimerSubscription = connectionStatusEmitter.addListener('stopTimer', this._stopTimer);
        this._viewCallDataSubscription = connectionStatusEmitter.addListener('viewcalldata', this.showAttendees);
        this._newMessageSubscription = connectionStatusEmitter.addListener('newMessage', this._setInCallMessage);

        if (AudioMode?.getSpeakerState) {
            AudioMode.getSpeakerState().then((speakerOn: boolean) => {
                this.setState({ speakerOn });
            }).catch(() => { });
        }

        this._syncOrientationMode();
        this._dismissConnectedCalleeInfoIfNeeded();

        this.props.dispatch(setS2SV2Theme(_audioOnlyEnabled ? 'light' : 'dark'));

        if (_audioOnlyEnabled && _startCarMode) {
            navigation.navigate(screen.conference.carmode);
        }
    }

    /**
     * Implements {@code Component#componentDidUpdate}.
     *
     * @inheritdoc
     */
    override componentDidUpdate(prevProps: IProps) {
        const {
            _audioOnlyEnabled,
            _showLobby,
            _startCarMode
        } = this.props;

        if (!prevProps._showLobby && _showLobby) {
            navigate(screen.lobby.root);
        }

        if (prevProps._showLobby && !_showLobby) {
            if (_audioOnlyEnabled && _startCarMode) {
                return;
            }

            navigate(screen.conference.main);
        }

        if (prevProps._audioOnlyEnabled !== _audioOnlyEnabled) {
            this._syncOrientationMode();
            this.props.dispatch(setS2SV2Theme(_audioOnlyEnabled ? 'light' : 'dark'));
        }

        this._dismissConnectedCalleeInfoIfNeeded();
    }

    /**
     * Implements {@link Component#componentWillUnmount()}. Invoked immediately
     * before this component is unmounted and destroyed. Disconnects the
     * conference described by the redux store/state.
     *
     * @inheritdoc
     * @returns {void}
     */
    override componentWillUnmount() {
        // Tear handling any hardware button presses for back navigation down.
        this._hardwareBackPressSubscription?.remove();
        this._connectionStatusSubscription?.remove();
        this._pipModeSubscription?.remove();
        this._stopTimer();
        this._startTimerSubscription?.remove?.();
        this._stopTimerSubscription?.remove?.();
        this._viewCallDataSubscription?.remove?.();
        this._newMessageSubscription?.remove?.();
        this.props.dispatch(updateSettings({
            callingType: undefined,
            isIncomingCall: false,
            isNativePipMode: false,
            nativeCallStatus: '',
            nativeHoldEnabled: false,
            nativeHoldPreviousAudioMuted: undefined
        } as any));
        Orientation.unlockAllOrientations();
        OpenMelpModule?.IsRotateMode?.(false);

        clearTimeout(this._expandedLabelTimeout.current ?? 0);
    }

    /**
     * Implements React's {@link Component#render()}.
     *
     * @inheritdoc
     * @returns {ReactElement}
     */
    override render() {
        const {
            _brandingStyles,
        } = this.props;

        return (
            <Container
                style={[
                    styles.conference,
                    _brandingStyles
                ]}>
                <BrandingImageBackground />
                {this._renderContent()}
            </Container>
        );
    }

    /**
     * Changes the value of the toolboxVisible state, thus allowing us to switch
     * between Toolbox and Filmstrip and change their visibility.
     *
     * @private
     * @returns {void}
     */
    _onClick() {
        const now = Date.now();
        const isDoubleTap = now - this.lastClickTime < DOUBLE_PRESS_DELAY;

        if (isDoubleTap && !this.props._shouldDisplayTileView) {
            // Double-tap in large video to go back to tile view.
            this.props.dispatch(setTileView(true));
        } else if (!isDoubleTap) {
            this._setToolboxVisible(!this.props._toolboxVisible);
        }

        this.lastClickTime = now;
    }

    /**
     * Handles a hardware button press for back navigation. Enters Picture-in-Picture mode
     * (if supported) or leaves the associated {@code Conference} otherwise.
     *
     * @returns {boolean} Exiting the app is undesired, so {@code true} is always returned.
     */
    _onHardwareBackPress() {
        let p;

        if (this.props._pictureInPictureEnabled) {
            const { PictureInPicture } = NativeModules;

            p = PictureInPicture.enterPictureInPicture();
        } else {
            p = Promise.reject(new Error('PiP not enabled'));
        }

        p.catch(() => {
            this.props.dispatch(appNavigate(undefined));
        });

        return true;
    }

    /**
     * Creates a function to be invoked when the onPress of the touchables are
     * triggered.
     *
     * @param {string} label - The identifier of the label that's onLayout is
     * triggered.
     * @returns {Function}
     */
    _createOnPress(label: string) {
        return () => {
            const { visibleExpandedLabel } = this.state;

            const newVisibleExpandedLabel
                = visibleExpandedLabel === label ? undefined : label;

            clearTimeout(this._expandedLabelTimeout.current);
            this.setState({
                visibleExpandedLabel: newVisibleExpandedLabel
            });

            if (newVisibleExpandedLabel) {
                this._expandedLabelTimeout.current = setTimeout(() => {
                    this.setState({
                        visibleExpandedLabel: undefined
                    });
                }, EXPANDED_LABEL_TIMEOUT);
            }
        };
    }

    /**
     * Renders the content for the Conference container.
     *
     * @private
     * @returns {React$Element}
     */
    _renderContent() {
        const {
            _aspectRatio,
            _audioOnlyEnabled,
            _connecting,
            _filmstripVisible,
            _isNativePipMode,
            _captionsPanelWidth,
            _liveTranslationPanelWidth,
            _localParticipantId,
            _reducedUI,
            _s2sV2PanelWidth,
            _shouldDisplayTileView,
            _toolboxVisible
        } = this.props;

        let alwaysOnTitleBarStyles;

        if (_reducedUI) {
            return this._renderContentForReducedUi();
        }

        if (_isNativePipMode) {
            const AvatarComponent = Avatar as any;

            return (
                <View style={styles.pipAvatarContainer as ViewStyle}>
                    <AvatarComponent
                        participantId={_localParticipantId}
                        size={120}
                        style={styles.pipAvatar as ViewStyle} />
                    {
                        _connecting
                        && <TintedView>
                            <LoadingIndicator />
                        </TintedView>
                    }
                </View>
            );
        }

        if (_audioOnlyEnabled) {
            const {
                _connecting,
                _isS2SV2Active,
                _toolboxVisible,
                insets,
                isTeamsCall,
                roomName
            } = this.props;
            const {
                connectionStatus,
                customToolboxHeight,
                inCallMessage,
                interval,
                showAttendees,
                speakerOn
            } = this.state;
            const secsToMinString = this.secondsToHMS(interval);
            const toolboxMargin = customToolboxHeight || hp('30%');
            const isLandscape = _aspectRatio === ASPECT_RATIO_WIDE;


            return (
                <AudioScreen>
                    <SafeAreaView style={(isTeamsCall ? { backgroundColor: 'black', flex: 1 } : { backgroundColor: 'rgb(252,252,252)', flex: 1 }) as ViewStyle}>
                        <UpperTextContainer isTeamsCall={isTeamsCall} />
                        <View style={(isTeamsCall ? styles.mainContainerTeamsStyle : styles.mainContainerOneToOneStyle) as ViewStyle}>
                            <CalleeDetails
                                connected={_connecting}
                                connectionState={connectionStatus}
                                isTeamsCall={isTeamsCall}
                                roomName={roomName}
                                secsToMinString={secsToMinString} />
                            <View
                                pointerEvents='box-none'
                                style={[styles.audioTranslationWrapper, { bottom: toolboxMargin }] as ViewStyle[]}>
                                <Captions onPress={this._onClick} />
                                <LiveCaptionsPanel onPress={this._onClick} />
                                <LiveTranslationPanel />
                                <S2SV2TranslationPanel onPress={this._onClick} />
                            </View>
                            <View
                                onLayout={this._onCustomToolboxLayout}
                                style={{ width: '100%', flexShrink: 0, zIndex: 10 }}>
                                <CustomisedToolBox
                                    isShowingAttendees={showAttendees}
                                    isTeamsCall={isTeamsCall}
                                    ismessage={inCallMessage}
                                    setMessagestate={this._setMessagestate}
                                    setSpeakerState={this._setSpeakerState}
                                    showAttendees={this.showAttendees}
                                    speakerOn={speakerOn} />
                            </View>
                            {showAttendees && <Attendees isTeamsCall={isTeamsCall} showAttendees={this.showAttendees} />}
                            <SafeAreaView
                                pointerEvents='box-none'
                                style={
                                    (_toolboxVisible
                                        ? [styles.titleBarSafeViewTransparent, { top: (insets?.top ?? 0) + 50 }]
                                        : styles.titleBarSafeViewTransparent) as ViewStyle
                                }>
                                <View
                                    pointerEvents='box-none'
                                    style={styles.expandedLabelWrapper}>
                                    <ExpandedLabelPopup visibleExpandedLabel={this.state.visibleExpandedLabel} />
                                </View>
                                <View
                                    pointerEvents='box-none'
                                    style={styles.alwaysOnTitleBar as ViewStyle}>
                                    {/* eslint-disable-next-line react/jsx-no-bind */}
                                    <AlwaysOnLabels createOnPress={this._createOnPress} />
                                </View>
                                {this._renderNotificationsContainer()}
                            </SafeAreaView>
                        </View>
                    </SafeAreaView>
                    <TranscriptionConsentDialog />
                </AudioScreen>
            );
        }

        if (_aspectRatio === ASPECT_RATIO_WIDE) {
            alwaysOnTitleBarStyles
                = !_shouldDisplayTileView && _filmstripVisible
                    ? styles.alwaysOnTitleBarWide
                    : styles.alwaysOnTitleBar;
        } else {
            alwaysOnTitleBarStyles = styles.alwaysOnTitleBar;

        }

        return (
            <>
                {/*
                  * The LargeVideo is the lowermost stacking layer.
                  *
                  * Wrapped in its own container so that in landscape, with the translated session panel or the live
                  * translation panel docked to the right, a margin on that same side can give the panel its strip
                  * while the video keeps only what is left - the panel is drawn later and so stacks over the video
                  * regardless, but without this the video would still be laid out under the full width of it rather
                  * than beside it.
                  */
                    _shouldDisplayTileView
                        ? <TileView onClick={this._onClick} />
                        : (
                            <View
                                style={[
                                    styles.largeVideoContainer,
                                    _s2sV2PanelWidth || _liveTranslationPanelWidth || _captionsPanelWidth
                                        ? {
                                            marginRight: _s2sV2PanelWidth
                                                + _liveTranslationPanelWidth
                                                + _captionsPanelWidth
                                        }
                                        : null
                                ] as ViewStyle[]}>
                                <LargeVideo onClick={this._onClick} />
                            </View>
                        )
                }

                {/*
                  * If there is a ringing call, show the callee's info.
                  */
                    <CalleeInfoContainer />
                }

                {/*
                  * The activity/loading indicator goes above everything, except
                  * the toolbox/toolbars and the dialogs.
                  */
                    _connecting
                    && <TintedView>
                        <LoadingIndicator />
                    </TintedView>
                }

                <View
                    pointerEvents='box-none'
                    style={styles.toolboxAndFilmstripContainer as ViewStyle}>

                    <Captions onPress={this._onClick} />
                    <SideToolbar
                        ismessage = { this.state.inCallMessage }
                        setMessagestate = { this._setMessagestate } />

                    {!_shouldDisplayTileView && <LonelyMeetingExperience />}
                </View>

                <FloatingLocalThumbnail />

                <SafeAreaView
                    edges={['left', 'right', 'top']}
                    pointerEvents='box-none'
                    style={
                        (_toolboxVisible
                            ? styles.titleBarSafeViewColor
                            : styles.titleBarSafeViewTransparent) as ViewStyle}>
                    <TitleBar _createOnPress={this._createOnPress} />
                </SafeAreaView>

                <SafeAreaView
                    edges={['bottom', 'left', 'right', !_toolboxVisible && 'top'].filter(Boolean) as Edge[]}
                    pointerEvents='box-none'
                    style={styles.titleBarSafeViewTransparent as ViewStyle}>
                    <View
                        pointerEvents='box-none'
                        style={styles.expandedLabelWrapper}>
                        <ExpandedLabelPopup visibleExpandedLabel={this.state.visibleExpandedLabel} />
                    </View>
                    <View
                        pointerEvents='box-none'
                        style={alwaysOnTitleBarStyles as ViewStyle}>
                        {/* eslint-disable-next-line react/jsx-no-bind */}
                        <AlwaysOnLabels createOnPress={this._createOnPress} />
                    </View>
                </SafeAreaView>

                <TestConnectionInfo />

                {/*
                  * The live captions panel, drawn from the same styles as the translated session panel below and put
                  * on screen the same way: not conditioned on the layout.
                  *
                  * It asks for the tile grid, which gives up room for it, but it cannot be made to depend on getting
                  * it. Tile view is refused outright on a deployment which disables it, and refused silently, which
                  * would leave a participant reading nothing while the room was being captioned around them.
                  */}
                <LiveCaptionsPanel onPress={this._onClick} />

                {/*
                  * The live translation call sits in the same place, for the same reason: the tile grid has already
                  * given up the room it takes.
                  */
                    _shouldDisplayTileView && <LiveTranslationPanel />
                }

                {/*
                  * The translated session panel, deliberately not conditioned on the layout the way the two above are.
                  *
                  * It asks for the tile grid, which gives up room for it, but it cannot be made to depend on getting
                  * it: tile view is refused outright on a deployment which disables it, and refused silently, which
                  * would leave a participant in a session they can hear and cannot see. Drawn wherever the meeting
                  * happens to be, over the large video if that is what is on screen.
                  */}
                <S2SV2TranslationPanel onPress={this._onClick} />

                {/*
                  * A webinar viewer joined before the presenters went live waits here, in the room already. Drawn
                  * under the toolbox so hang up stays within reach; Go Live from a presenter takes it away.
                  */
                    this.props._showWebinarWaiting
                    && <View style = { webinarStyles.visitorsQueueOverlay as ViewStyle }>
                        <VisitorsQueue />
                    </View>
                }

                {/*
                  * The toolbox is overlaid last, in tile view and out of it alike, so that it stacks above the live
                  * captions, live translation and translated session panels drawn just before it - drawn earlier, a
                  * panel open over the large video covered it and left no way to reach hangup.
                  *
                  * Overlaid on the tile grid rather than laid out below it: in the flow the toolbox shrank the grid's
                  * container, and the paged grid (more than six participants) clips to that container, which left a
                  * black strip behind the toolbox.
                  */}
                <View
                    pointerEvents='box-none'
                    style={styles.toolboxAndFilmstripContainer as ViewStyle}>
                    {!_shouldDisplayTileView && <Filmstrip />}
                    {this._renderNotificationsContainer()}
                    <Toolbox />
                </View>
            </>
        );
    }

    /**
     * Renders the content for the Conference container when in "reduced UI" mode.
     *
     * @private
     * @returns {React$Element}
     */
    _renderContentForReducedUi() {
        const { _connecting } = this.props;

        return (
            <>
                <LargeVideo onClick={this._onClick} />

                {
                    _connecting
                    && <TintedView>
                        <LoadingIndicator />
                    </TintedView>
                }
            </>
        );
    }

    /**
     * Renders a container for notifications to be displayed by the
     * base/notifications feature.
     *
     * @private
     * @returns {React$Element}
     */
    _renderNotificationsContainer() {
        const notificationsStyle: ViewStyle = {};

        // In the landscape mode (wide) there's problem with notifications being
        // shadowed by the filmstrip rendered on the right. This makes the "x"
        // button not clickable. In order to avoid that a margin of the
        // filmstrip's size is added to the right.
        //
        // Pawel: after many attempts I failed to make notifications adjust to
        // their contents width because of column and rows being used in the
        // flex layout. The only option that seemed to limit the notification's
        // size was explicit 'width' value which is not better than the margin
        // added here.
        const { _aspectRatio, _filmstripVisible } = this.props;
        const isWideIosFilmstripOnLeft = Platform.OS === 'ios' && _aspectRatio !== ASPECT_RATIO_NARROW;

        if (_filmstripVisible && _aspectRatio !== ASPECT_RATIO_NARROW) {
            if (isWideIosFilmstripOnLeft) {
                notificationsStyle.marginLeft = FILMSTRIP_SIZE;
            } else {
                notificationsStyle.marginRight = FILMSTRIP_SIZE;
            }
        }

        return super.renderNotificationsContainer(
            {
                shouldDisplayTileView: this.props._shouldDisplayTileView,
                style: notificationsStyle,
                toolboxVisible: this.props._toolboxVisible
            }
        );
    }

    _dismissConnectedCalleeInfoIfNeeded() {
        const {
            _calleeInfoVisible,
            _hasConnectedRemoteParticipant,
            _nativeCallStatus,
            dispatch
        } = this.props;

        if (_calleeInfoVisible
            && !_hasConnectedRemoteParticipant
            && _nativeCallStatus === 'Connected') {
            dispatch(setCalleeInfoVisible(false));
        }
    }

    /**
     * Dispatches an action changing the visibility of the {@link Toolbox}.
     *
     * @private
     * @param {boolean} visible - Pass {@code true} to show the
     * {@code Toolbox} or {@code false} to hide it.
     * @returns {void}
     */
    _setToolboxVisible(visible: boolean) {
        this.props.dispatch(setToolboxVisible(visible));
    }
}

/**
 * Maps (parts of) the redux state to the associated {@code Conference}'s props.
 *
 * @param {Object} state - The redux state.
 * @param {any} _ownProps - Component's own props.
 * @private
 * @returns {IProps}
 */
function _mapStateToProps(state: IReduxState, _ownProps: any) {
    const { isOpen } = state['features/participants-pane'];
    const { aspectRatio, reducedUI } = state['features/base/responsive-ui'];
    const { backgroundColor } = state['features/dynamic-branding'];
    const settings: any = state['features/base/settings'];
    const config: any = state['features/base/config'] || {};
    const { startCarMode } = settings;
    const { enabled: audioOnlyEnabled } = state['features/base/audio-only'];
    const localParticipant = getLocalParticipant(state);
    const remoteParticipants = getRemoteParticipants(state);
    const brandingStyles = backgroundColor ? {
        background: backgroundColor
    } : undefined;
    const hasConnectedRemoteParticipant
        = Array.from(remoteParticipants.values()).some(participant => !isScreenShareParticipant(participant));

    return {
        ...abstractMapStateToProps(state),
        _aspectRatio: aspectRatio,
        _audioOnlyEnabled: Boolean(audioOnlyEnabled),
        _brandingStyles: brandingStyles,
        _carMode: state['features/video-layout'].carMode,
        _calleeInfoVisible: Boolean(state['features/invite'].calleeInfoVisible),
        _calendarEnabled: isCalendarEnabled(state),
        _connecting: isConnecting(state),
        _disableSelfView: getHideSelfView(state),
        _filmstripVisible: isFilmstripVisible(state),
        _hasConnectedRemoteParticipant: hasConnectedRemoteParticipant,
        _isNativePipMode: Boolean(settings?.isNativePipMode),
        _isParticipantsPaneOpen: isOpen,
        _isS2SV2Active: isS2SV2Active(state),
        _largeVideoParticipantId: state['features/large-video'].participantId,
        _captionsPanelWidth: getCaptionsPanelWidth(state),
        _liveTranslationPanelWidth: getLiveTranslationPanelWidth(state),
        _localParticipantId: localParticipant?.id,
        _nativeCallStatus: settings?.nativeCallStatus || '',
        _pictureInPictureEnabled: isPipEnabled(state),
        _reducedUI: reducedUI,
        _s2sV2PanelWidth: getS2SV2PanelWidth(state),
        _showLobby: getIsLobbyVisible(state),
        _showWebinarWaiting: isWorkshopVisitor(state) && showVisitorsQueue(state),
        _startCarMode: startCarMode,
        _toolboxVisible: isToolboxVisible(state),
        isTeamsCall: (settings?.callIdentityType || config.callIdentityType)
            ? (settings?.callIdentityType || config.callIdentityType) !== 'direct'
            : Boolean(settings?.isGroupCall ?? config.isGroupCall),
        participant: getParticipantCountRemoteOnly(state),
        participants: getParticipants(state),
        _participants: state['features/base/participants'],
        roomName: settings?.callDisplayName || config.callDisplayName
            || settings?.teamName || config.teamName || getConferenceName(state) || ''
    };
}

export default withSafeAreaInsets(connect(_mapStateToProps)(props => {
    const dispatch = useDispatch();

    useFocusEffect(useCallback(() => {
        dispatch({ type: CONFERENCE_FOCUSED });
        setPictureInPictureEnabled(true);

        return () => {
            dispatch({ type: CONFERENCE_BLURRED });
            setPictureInPictureEnabled(false);
        };
    }, []));

    return ( // @ts-ignore
        <Conference {...props} />
    );
}));
