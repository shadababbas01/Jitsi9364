import { Dimensions, PixelRatio } from 'react-native';
import { widthPercentageToDP as wp, heightPercentageToDP as hp } from 'react-native-responsive-screen';

import BaseTheme from '../../../base/ui/components/BaseTheme.native';

export const SECURITY_CALL_LOGO = require('../../../../../images/security_call.png');
export const CALL_ICON = require('../../../../../images/path.png');
export const CALL_ONETOONE_ICON = require('../../../../../images/pathOneToOne.png');
export const DESKTOP_ENABLED_ICON = require('../../../../../images/desktop-enable.png');
export const DESKTOP_DISABLED_ICON = require('../../../../../images/desktop-disable.png');
export const VIEW_ATTENDEES_ENABLED_ICON = require('../../../../../images/Icon-viewattendees.png');
export const VIEW_ATTENDEES_DISABLED_ICON = require('../../../../../images/Icon-viewattendees-disable.png');
export const ADD_CALL_ICON = require('../../../../../images/ic_invite_24px.png');
export const AUDIO_MUTE_DISABLED_ICON = require('../../../../../images/Icon-unmute.png');
export const AUDIO_MUTE_ENABLED_ICON = require('../../../../../images/Icon-mute.png');
export const VIDEO_CALL_DISABLED_ICON = require('../../../../../images/videoCall-disable.png');
export const VIDEO_CALL_ENABLED_ICON = require('../../../../../images/videoCall-enable.png');
export const SPEAKER_DISABLED_ICON = require('../../../../../images/Icon-speakeroff.png');
export const SPEAKER_ENABLED_ICON = require('../../../../../images/Icon-speakeron.png');
export const SPEAKER_TEAMS_INACTIVE_ICON = require('../../../../../images/speaker-disabled.png');
export const AUDIO_MUTE_TEAMS_INACTIVE_ICON = require('../../../../../images/mute_disabled.png');
export const VIDEO_TEAMS_INACTIVE_ICON = require('../../../../../images/video-inactive-teams.png');
export const VIDEO_ONE_TO_ONE_INACTIVE_ICON = require('../../../../../images/video-inactive-one-one.png');
export const SPEAKER_ONE_TO_ONE_INACTIVE_ICON = require('../../../../../images/speaker-inactive-one-one.png');
export const AUDIO_MUTE_ONE_TO_ONE_INACTIVE_ICON = require('../../../../../images/mute-inactive-one-one.png');
export const MESSAGE_ICON = require('../../../../../images/Icon-callingmessage.png');
export const END_CALL_ICON = require('../../../../../images/group.png');
export const HOLD_ENABLED_ICON = require('../../../../../images/Icon-unhold.png');
export const HOLD_DISABLED_ICON = require('../../../../../images/Icon-hold.png');
export const BACK_ICON = require('../../../../../images/page1.png');
export const ADD_ICON = require('../../../../../images/shape.png');
export const CROSS_ICON = require('../../../../../images/cross.png');
export const BLUETOOTH = require('../../../../../images/bluetooth.png');
export const ENCRYPTED_IMG = require('../../../../../images/test.png');
export const S_END_CALL_ICON = require('../../../../../images/endcalles.png');
export const P_END_CALL_ICON = require('../../../../../images/endcallpt.png');
export const DE_END_CALL_ICON = require('../../../../../images/endcallde.png');
export const VI_END_CALL_ICON = require('../../../../../images/VI_END_CALL_ICON.png');
export const NODOT = require('../../../../../images/nodot.png');
export const DOT = require('../../../../../images/dot.png');
export const INSECURE_ROOM_NAME_LABEL_COLOR = BaseTheme.palette.actionDanger;

const TITLE_BAR_BUTTON_SIZE = 20;
const ROUND_BUTTON_SIZE = 48;

/**
 * How far the picture-in-picture button is lifted above its slot, in dp, in every type of call.
 */
const PIP_BUTTON_LIFT = -BaseTheme.spacing[2];

/**
 * How far below the top of the conference the side toolbar's first button starts, in dp, in portrait and in
 * landscape. The title bar's picture-in-picture button lines up with it.
 */
export const SIDE_TOOLBAR_TOP = BaseTheme.spacing[4];
export const SIDE_TOOLBAR_TOP_LANDSCAPE = 12;

/**
 * The title bar's own top padding, in dp.
 */
export const TITLE_BAR_PADDING_TOP = BaseTheme.spacing[2];

const SCREEN_WIDTH = Dimensions.get('window').width;
const SCALE = 414;
const WIDTH = 414;
const HEIGHT = 736;

function getRatio() {
    const val = PixelRatio.get();

    if (val <= 1) {
        return 1;
    } else if (val > 1 && val <= 2) {
        return 2;
    } else if (val > 2 && val <= 3) {
        return 3;
    }

    return 4;
}

const scaleFontSize = (fontSize: number) => {
    const ratio = fontSize / SCALE;
    const newSize = Math.round(ratio * SCREEN_WIDTH);

    return newSize;
};

function calculatePercentageHeight(size: number, scale = HEIGHT) {
    return `${(size / scale * 100)}%`;
}

function calculatePercentageWidth(size: number, scale = WIDTH) {
    return `${(size / scale * 100)}%`;
}

const commonStyles = {
    attendeesContainer: {
        width: '100%',
        height: '100%',
        zOrder: 2,
        backgroundColor: 'white',
        position: 'absolute' as const,
        flexDirection: 'column' as const,
        justifyContent: 'flex-start' as const
    },
    attendeesTopContainer: {
        width: '100%',
        flexDirection: 'row' as const,
        justifyContent: 'space-between' as const,
        paddingTop: 22,
        paddingLeft: 20,
        paddingRight: 20,
        backgroundColor: 'white'
    },
    participantItemContainerStyle: {
        height: 89,
        width: '100%',
        flexDirection: 'row' as const,
        alignItems: 'center' as const,
        justifyContent: 'flex-start' as const,
        backgroundColor: 'rgb(248, 248, 248)',
        paddingLeft: 20,
        paddingRight: 26,
        borderRadius: 9.5
    },

    participantNameSectionStyle: {
        flex: 1,
        flexDirection: 'row' as const,
        alignItems: 'center' as const,
        justifyContent: 'space-between' as const,
        backgroundColor: 'rgb(248, 248, 248)',
        paddingLeft: 20
    },
    pariticipantNameTextStyle: {
        fontSize: 15,
        fontFamily: 'AkzidenzGroteskPro-Bold',
        color: 'rgb(34,32,32)'
    },

    pariticipantPositionTextStyle: {
        marginTop: 1,
        fontSize: 13,
        fontFamily: 'AkzidenzGroteskPro-Regular',
        color: 'rgb(115,112,112)'
    }
};



/**
 * The styles of the safe area view that contains the title bar.
 */
const titleBarSafeView = {
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0
};

const alwaysOnTitleBar = {
    alignItems: 'center',
    alignSelf: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, .5)',
    borderRadius: BaseTheme.shape.borderRadius,
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: BaseTheme.spacing[3],
    paddingRight: BaseTheme.spacing[0],
    '&:not(:empty)': {
        padding: BaseTheme.spacing[1]
    }
};

/**
 * The styles of the feature conference.
 */
export default {

    /**
     * {@code Conference} Style.
     */
    conference: {
        alignSelf: 'stretch',
        backgroundColor: BaseTheme.palette.uiBackground,
        flex: 1
    },

    // Fills whatever it is given, same as {@code LargeVideo} does on its own with no wrapper - except in landscape
    // with the translated session panel open, where a margin is added at render time to give the panel the strip it
    // is docked into, and the video keeps only what that margin leaves.
    largeVideoContainer: {
        flex: 1
    },

    pipAvatarContainer: {
        alignItems: 'center',
        flex: 1,
        justifyContent: 'center'
    },

    pipAvatar: {
        opacity: 0.98
    },

    displayNameContainer: {
        margin: BaseTheme.spacing[3]
    },

    connectionStatusContainer: {
        alignSelf: 'stretch',
        marginTop: BaseTheme.spacing[1],
        minWidth: 0
    },

    connectionStatusText: {
        ...BaseTheme.typography.bodyShortBold,
        alignSelf: 'stretch',
        color: BaseTheme.palette.text01,
        flexShrink: 0,
        includeFontPadding: false,
        marginTop: 2,
        paddingHorizontal: BaseTheme.spacing[2],
        textAlign: 'center'
    },

    /**
     * View that contains the indicators.
     */
    indicatorContainer: {
        flex: 1,
        flexDirection: 'row'
    },

    titleBarButtonContainer: {
        borderRadius: 3,
        height: BaseTheme.spacing[7],
        marginTop: BaseTheme.spacing[1],
        marginRight: BaseTheme.spacing[1],
        zIndex: 1,
        width: BaseTheme.spacing[7]
    },

    titleBarButton: {
        iconStyle: {
            color: BaseTheme.palette.icon01,
            padding: 12,
            fontSize: TITLE_BAR_BUTTON_SIZE
        },
        underlayColor: 'transparent'
    },

    lonelyMeetingContainer: {
        alignSelf: 'stretch',
        alignItems: 'center',
        padding: BaseTheme.spacing[3]
    },

    lonelyMessage: {
        color: BaseTheme.palette.text01,
        paddingVertical: BaseTheme.spacing[2]
    },

    pipButtonContainer: {
        alignItems: 'center',
        height: ROUND_BUTTON_SIZE,
        justifyContent: 'center',
        marginLeft: BaseTheme.spacing[3],

        // Lifts the picture-in-picture button closer to the top edge of the audio call header.
        transform: [ { translateY: PIP_BUTTON_LIFT } ],
        width: ROUND_BUTTON_SIZE,
        zIndex: 1
    },

    titleBarSafeViewColor: {
        ...titleBarSafeView,
    },

    titleBarSafeViewTransparent: {
        ...titleBarSafeView
    },

    titleBarWrapper: {
        alignItems: 'flex-start',
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: BaseTheme.spacing[3],
        paddingTop: TITLE_BAR_PADDING_TOP
    },

    titleBarLeft: {
        alignItems: 'flex-start',

        width: 66
    },

    titleBarCenter: {
        alignItems: 'center',
        flex: 1,
        minWidth: 0,
        paddingHorizontal: BaseTheme.spacing[2]
    },

    titleBarRightSpacer: {
        width: ROUND_BUTTON_SIZE
    },

    titleBarLabels: {
        marginTop: BaseTheme.spacing[2]
    },

    titleBarRoundButton: {
        iconStyle: {
            color: BaseTheme.palette.icon01,
            fontSize: TITLE_BAR_BUTTON_SIZE
        },
        style: {
            alignItems: 'center',
            backgroundColor: '#4949498f',
            borderRadius: ROUND_BUTTON_SIZE / 2,
            height: ROUND_BUTTON_SIZE,
            justifyContent: 'center',
            width: ROUND_BUTTON_SIZE
        },
        underlayColor: 'transparent'
    },

    meetingNameRow: {
        alignItems: 'center',
        alignSelf: 'stretch',
        flexDirection: 'row',
        justifyContent: 'center'
    },

    // Beside the webinar participant count the name only shrinks, rather than stretching across the row.
    meetingNameBesideCount: {
        alignSelf: 'auto',
        maxWidth: undefined
    },

    meetingName: {
        ...BaseTheme.typography.heading6,
        alignSelf: 'stretch',
        color: BaseTheme.palette.text01,
        flexShrink: 1,
        includeFontPadding: false,
        maxWidth: '100%',
        paddingHorizontal: BaseTheme.spacing[1],
        textAlign: 'center'
    },

    meetingTimer: {
        ...BaseTheme.typography.bodyShortBold,
        color: BaseTheme.palette.text01,
        flexShrink: 0,
        minWidth: 64,
        marginTop: 2,
        textAlign: 'center'
    },

    alwaysOnTitleBar: {
        ...alwaysOnTitleBar,
        marginRight: BaseTheme.spacing[2]
    },

    alwaysOnTitleBarWide: {
        ...alwaysOnTitleBar,
        marginRight: BaseTheme.spacing[12]
    },

    expandedLabelWrapper: {
        zIndex: 1
    },

    roomTimer: {
        ...BaseTheme.typography.bodyShortBold,
        color: BaseTheme.palette.text01,
        flexShrink: 0,
        minWidth: 64,
        lineHeight: 14,
        textAlign: 'center'
    },

    roomTimerView: {
        backgroundColor: BaseTheme.palette.ui03,
        borderRadius: BaseTheme.shape.borderRadius,
        height: 32,
        minWidth: 0,
        justifyContent: 'center',
        paddingHorizontal: BaseTheme.spacing[2],
        paddingVertical: BaseTheme.spacing[1]
    },

    roomName: {
        color: BaseTheme.palette.text01,
        ...BaseTheme.typography.bodyShortBold,
        flexShrink: 1,
        maxWidth: '100%',
        paddingVertical: 6
    },

    roomNameView: {
        backgroundColor: 'rgba(0,0,0,0.6)',
        borderBottomLeftRadius: 3,
        borderTopLeftRadius: 3,
        flexShrink: 1,
        minWidth: 0,
        justifyContent: 'center',
        paddingHorizontal: 10
    },

    roomNameWrapper: {
        flexDirection: 'row',
        marginRight: 10,
        marginLeft: 8,
        flexShrink: 1,
        flexGrow: 1
    },

    /**
     * The style of the {@link View} which expands over the whole
     * {@link Conference} area and splits it between the {@link Filmstrip} and
     * the {@link Toolbox}.
     */
    toolboxAndFilmstripContainer: {
        bottom: 0,
        flexDirection: 'column',
        justifyContent: 'flex-end',
        left: 0,
        position: 'absolute',
        right: 0,
        top: 0
    },


    sideToolbar: {
        position: 'absolute',
        right: BaseTheme.spacing[3],
        top: SIDE_TOOLBAR_TOP,
        zIndex: 2
    },

    audioSideToolbar: {
        position: 'absolute' as const,
        right: BaseTheme.spacing[3],
        top: BaseTheme.spacing[1],
        zIndex: 2
    },

    sideToolbarStack: {
        alignItems: 'center'
    },

    sideToolbarButtonWrapper: {
        marginBottom: BaseTheme.spacing[3],
    },
    raiseHandIndicator: {
        alignItems: 'center',
        backgroundColor: '#16253a',
        borderColor: '#4c8dff',
        borderRadius: 24,
        borderWidth: 2,
        height: 28,
        justifyContent: 'center',
        position: 'relative',
        width: 40
    },
    sideToolbarButtonBadgeWrapper: {
        alignItems: 'center',
        backgroundColor: '#16253a',
        borderColor: '#4c8dff',
        borderRadius: 24,
        borderWidth: 2,
        height: 48,
        justifyContent: 'center',
        position: 'relative',
        width: 60
    },

    sideToolbarButton: {
        iconStyle: {
            color: BaseTheme.palette.icon01,
            fontSize: 20
        },
        style: {
            alignItems: 'center',
            backgroundColor: '#494949ff',
            borderRadius: 60 / 2,
            height: 56,
            justifyContent: 'center',
            width: 56
        },
        underlayColor: 'transparent'
    },

    sideToolbarButtonRaiseHand: {
        iconStyle: {
            color: '#8bc1ff',
            fontSize: 22
        },
        style: {
            alignItems: 'flex-start',
            backgroundColor: 'transparent',
            borderRadius: 24,
            bottom: 0,
            justifyContent: 'center',
            left: 0,
            paddingLeft: 7,
            position: 'absolute',
            right: 0,
            top: 0
        },
        underlayColor: 'transparent'
    },
    ThumbnailButtonRaiseHand: {
        iconStyle: {
            color: '#8bc1ff',
            fontSize: 22
        },
        style: {
            alignItems: 'flex-start',
            backgroundColor: 'transparent',
            borderRadius: 24,
            bottom: 0,
            justifyContent: 'center',
            left: 0,
            paddingLeft: 5,
            position: 'absolute',
            right: 0,
            top: 0
        },
        underlayColor: 'transparent'
    },

    sideToolbarBadge: {
        alignItems: 'center',
        bottom: 0,
        justifyContent: 'center',
        minWidth: 16,
        position: 'absolute',
        right: 7,
        top: 0
    },

    sideToolbarBadgeText: {
        color: '#ffffff',
        ...BaseTheme.typography.bodyShortBold,
        textAlign: 'center'
    },
    sideToolbarBadgeTextRaiseHand: {
        backgroundColor: BaseTheme.palette.ui03,
        borderRadius: BaseTheme.spacing[2],
        borderColor: 'white',
        overflow: 'hidden',
        height: 18,
        minWidth: 18,
        color: BaseTheme.palette.text01,
        ...BaseTheme.typography.labelBold,
        position: 'absolute',
        right: 4,   // inside
        top: 4,     // inside
        textAlign: 'center',
        paddingHorizontal: 2
    },

    insecureRoomNameLabel: {
        backgroundColor: INSECURE_ROOM_NAME_LABEL_COLOR,
        borderRadius: BaseTheme.shape.borderRadius,
        height: 32
    },

    raisedHandsCountLabel: {
        alignItems: 'center',
        backgroundColor: BaseTheme.palette.warning02,
        borderRadius: BaseTheme.shape.borderRadius,
        flexDirection: 'row',
        marginBottom: BaseTheme.spacing[0],
        marginLeft: BaseTheme.spacing[0]
    },

    raisedHandsCountLabelText: {
        color: BaseTheme.palette.uiBackground,
        paddingLeft: BaseTheme.spacing[2]
    },

    headerRightActions: {
        flexDirection: 'row' as const,
        alignItems: 'center' as const,
        justifyContent: 'flex-end' as const,
        marginRight: 15,
    },
    headerTranslationButtonWrapper: {
        marginRight: 6,
        alignItems: 'center' as const,
        justifyContent: 'center' as const
    },
    moreButtonContainer: {
        alignItems: 'center' as const,
        justifyContent: 'center' as const
    },
    moreIcon: {
        // more icon style
    },
    selectSoundDeviceVideoStyle: {
        position: 'absolute' as const,
        top: hp('2.7%'),
        right: wp('4.83%')
    },
    mainContainerTeamsStyle: {
        backgroundColor: 'black',
        flex: 1,
        flexDirection: 'column' as const,
        justifyContent: 'space-between' as const
    },

    mainContainerOneToOneStyle: {
        backgroundColor: 'rgb(252,252,252)',
        flex: 1,
        flexDirection: 'column' as const,
        justifyContent: 'space-between' as const
    },

    audioTranslationWrapper: {
        position: 'absolute' as const,
        top: 0,
        left: 0,
        right: 0,
        justifyContent: 'flex-end' as const
    },

    upperTextTeamContainerStyle: {
        color: 'white',
        width: '100%',
        textAlign: 'center' as const,
        fontSize: scaleFontSize(11),
        fontFamily: 'AkzidenzGroteskPro-Bold'
    },
    customFilmstripViewBoxStyle: {
        height: hp('0.01%'),
        width: hp('0.01%'),
        borderRadius: 18,
        borderWidth: 1,
        padding: 4,
        borderColor: 'rgba(0,0,0,0)',
        paddingBottom: 1000
    },
    upperTextOneToOneContainerStyle: {
        color: '#222220',
        width: '100%',
        textAlign: 'center' as const,
        fontSize: scaleFontSize(11),
        fontFamily: 'AkzidenzGroteskPro-Bold'
    },
    parentViewStyle: {
        flexDirection: 'row' as const,
        marginTop: 5,
        justifyContent: 'space-between' as const,
        alignItems: 'center' as const
    },
    headerTitleContainer: {
        alignItems: 'center' as const,
        left: 0,
        position: 'absolute' as const,
        right: 0
    },
    encryptedContainerStyle: {
        flexDirection: 'row' as const,
        justifyContent: 'flex-start' as const,
        position: 'absolute' as const,
        right: wp('4.83%')
    },
    securityLogoImageStyle: {
        height: hp('2.7%'),
        width: wp('4.83%')
    },
    encryptedTextTeamStyle: {
        color: 'white',
        fontSize: scaleFontSize(8),
        marginTop: hp('0.679%'),
        fontFamily: 'AkzidenzGroteskPro-Bold',
        textAlign: 'center' as const
    },
    encryptedTextOneToOneStyle: {
        color: 'rgb(201,207,215)',
        fontSize: scaleFontSize(8),
        marginTop: hp('0.679%'),
        fontFamily: 'AkzidenzGroteskPro-Bold',
        textAlign: 'center' as const
    },
    calleeContainerStyle: {
        marginTop: hp('4.07%'),
        flexDirection: 'column' as const,
        alignItems: 'center' as const,
        justifyContent: 'flex-start' as const
    },

    callerTimeTeamContainerStyle: {
        flexDirection: 'row' as const,
        alignItems: 'center' as const,
        backgroundColor: 'rgb(255,255,255)',
        borderRadius: 99,
        position: 'absolute' as const,
        paddingLeft: wp('2.41%'),
        paddingRight: wp('2.41%'),
        height: hp('4.08%'),
        minWidth: wp('22.22%'),
        top: hp('19.8%')
    },

    callerTimeOneToOneContainerStyle: {
        flexDirection: 'row' as const,
        alignItems: 'center' as const,
        backgroundColor: 'rgb(34, 32, 32)',
        borderRadius: 99,
        position: 'absolute' as const,
        paddingLeft: wp('2.41%'),
        paddingRight: wp('2.41%'),
        height: hp('4.08%'),
        minWidth: wp('22.22%'),
        top: hp('19.8%')
    },

    callIcon: {
        height: hp(calculatePercentageHeight(13)),
        width: hp(calculatePercentageHeight(13))
    },

    callOneToOneIcon: {
        height: hp('2.85%'),
        width: wp('5.07%'),
        marginTop: hp('0.679%')
    },

    timerTextTeamStyle: {
        ...BaseTheme.typography.bodyShortBold,
        lineHeight: 14,
        fontSize: scaleFontSize(13),
        marginLeft: wp('1.93%'),
        color: 'rgb(34,32,32)'
    },

    timerTextOneToOneStyle: {
        ...BaseTheme.typography.bodyShortBold,
        lineHeight: 14,
        fontSize: scaleFontSize(13),
        marginLeft: wp('1.93%'),
        color: 'rgb(255, 255, 255)'
    },

    teamTextStyle: {
        marginTop: hp('4.07%'),
        fontSize: scaleFontSize(24),
        fontFamily: 'AkzidenzGroteskPro-Bold',
        color: 'white',
        maxWidth: '100%',
        paddingHorizontal: wp('5%'),
        textAlign: 'center' as const
    },

    oneToOneTextStyle: {
        marginTop: hp('4.07%'),
        fontSize: scaleFontSize(24),
        fontFamily: 'AkzidenzGroteskPro-Bold',
        color: 'rgb(34,32,32)',
        maxWidth: '100%',
        paddingHorizontal: wp('5%'),
        textAlign: 'center' as const
    },

    participantTextStyle: {
        fontSize: scaleFontSize(17),
        color: 'rgb(238,65,54)',
        fontFamily: 'AkzidenzGroteskPro-Light'
    },

    calleeViewBoxStyle: {
        height: hp('22.01%'),
        width: hp('22.01%'),
        borderRadius: 18,
        alignItems: 'center' as const,
        justifyContent: 'center' as const,
        backgroundColor: 'rgba(214,219,225,0.2)'
    },

    imageViewBoxStyle: {
        height: hp('22.01%'),
        width: hp('22.01%'),
        borderRadius: 18,
        padding: 4
    },

    calleeInitialStyle: {
        fontSize: scaleFontSize(64),
        color: 'rgb(255,255,255)'
    },

    connectionStatusOneToOneTextStyle: {
        alignSelf: 'stretch',
        includeFontPadding: true,
        maxWidth: '100%',
        marginTop: hp('0.5%'),
        fontSize: scaleFontSize(13),
        lineHeight: scaleFontSize(20),
        paddingBottom: 2,
        color: 'black',
        textAlign: 'center' as const
    },

    connectionStatusTeamsTextStyle: {
        alignSelf: 'stretch',
        includeFontPadding: true,
        maxWidth: '100%',
        marginTop: hp('0.5%'),
        fontSize: scaleFontSize(13),
        lineHeight: scaleFontSize(20),
        paddingBottom: 2,
        color: 'white',
        textAlign: 'center' as const
    },

    connectionStatusHiddenTextStyle: {
        marginTop: hp('-0.5%')
    },

    toolBoxContainerStyle: {
        paddingBottom: hp('2.72%'),
        paddingLeft: wp('4.83%'),
        paddingRight: wp('4.83%'),
        flexDirection: 'column' as const,
        alignItems: 'center' as const,
        justifyContent: 'space-between' as const,
        width: '100%',
        flexShrink: 0
    },

    toolBoxSectionContainerStyle: {
        flexDirection: 'row' as const,
        justifyContent: 'space-between' as const,
        width: '100%',
        alignItems: 'center' as const
    },

    toolBoxFunctionContainerStyle: {
        flexDirection: 'column' as const,
        justifyContent: 'flex-start' as const,
        alignItems: 'center' as const,
        width: wp('24.15%'),
        paddingTop: hp('3.3%'),
        paddingBottom: hp('3.3%')
    },

    endCallFunctionContainerStyle: {
        marginTop: getRatio() === 1 ? 2 : 5,
        height: getRatio() === 1 ? 90 : getRatio() === 2 ? 110 : getRatio() === 3 ? 110 : 135,
        width: getRatio() === 1 ? 90 : getRatio() === 2 ? 110 : getRatio() === 3 ? 110 : 135,
        flex: 1,
        justifyContent: 'center' as const,
        flexDirection: 'column' as const
    },

    messageFunctionContainerStyle: {
        marginTop: hp('0.69%'),
        flexDirection: 'column' as const,
        justifyContent: 'flex-start' as const,
        alignItems: 'center' as const,
        width: wp('24.15%'),
        paddingTop: hp('1.35%'),
        paddingBottom: hp('1.35%'),
        paddingLeft: wp('2.415%'),
        paddingRight: wp('2.415%')
    },

    holdFunctionContainerStyle: {
        marginTop: hp('0.69%'),
        flexDirection: 'column' as const,
        justifyContent: 'flex-start' as const,
        alignItems: 'center' as const,
        width: wp('24.15%'),
        paddingTop: hp('1.35%'),
        paddingBottom: hp('1.35%'),
        paddingLeft: wp('2.415%'),
        paddingRight: wp('2.415%')
    },

    toolBoxIconStyle: {
        height: hp('6.00%'),
        width: hp('6.00%')
    },

    speakerIconStyle: {
        width: wp(calculatePercentageWidth(31)),
        height: 30 / 31 * wp(calculatePercentageWidth(31)),
        marginBottom: hp(`${11.4 / HEIGHT * 100}%`)
    },

    holdIconStyle: {
        width: wp(calculatePercentageWidth(30)),
        height: 24 / 22 * wp(calculatePercentageWidth(22)),
        marginBottom: hp(`${15.3 / HEIGHT * 100}%`)
    },

    endIconStyle: {
        flex: 1,
        width: undefined,
        height: undefined,
        overflow: 'visible' as const
    },

    muteIconStyle: {
        width: wp(calculatePercentageWidth(31)),
        height: (33 / 31) * wp(calculatePercentageWidth(31)),
        marginBottom: hp(`${9.9 / HEIGHT * 100}%`)
    },

    messageIconStyle: {
        width: wp(calculatePercentageWidth(30)),
        height: (27 / 30) * wp(calculatePercentageWidth(30)),
        marginBottom: hp(`${14 / HEIGHT * 100}%`)
    },

    videoIconStyle: {
        width: wp(calculatePercentageWidth(34)),
        height: (23 / 34) * wp(calculatePercentageWidth(34)),
        marginBottom: hp(`${14.7 / HEIGHT * 100}%`),
        marginTop: 3
    },

    attendeesIconStyle: {
        width: wp(calculatePercentageWidth(38)),
        height: 25 / 38 * wp(calculatePercentageWidth(38)),
        marginBottom: hp(`${16 / HEIGHT * 100}%`)
    },

    desktopIconStyle: {
        width: wp(calculatePercentageWidth(22)),
        height: (30 / 22) * wp(calculatePercentageWidth(22)),
        marginBottom: hp(`${10 / HEIGHT * 100}%`)
    },

    addCallIconStyle: {
        width: wp(calculatePercentageWidth(27)),
        height: wp(calculatePercentageWidth(27)),
        marginBottom: hp(`${16.3 / HEIGHT * 100}%`)
    },

    endCallIconStyle: {
        flex: 1
    },
    toolBoxFunctionTextTeamStyle: {
        fontSize: scaleFontSize(8),
        textAlign: 'center' as const,
        color: 'white',
        fontFamily: 'AkzidenzGroteskPro-Bold'
    },

    toolBoxFunctionInactiveTeamStyle: {
        fontSize: scaleFontSize(8),
        textAlign: 'center' as const,
        color: 'white',
        fontFamily: 'AkzidenzGroteskPro-Bold'
    },

    toolBoxFunctionInactiveOneToOneStyle: {
        fontSize: scaleFontSize(8),
        textAlign: 'center' as const,
        color: 'rgb(34,32,32)',
        fontFamily: 'AkzidenzGroteskPro-Bold'
    },

    toolBoxFunctionTextOneToOneStyle: {
        fontSize: scaleFontSize(8),
        textAlign: 'center' as const,
        color: 'rgb(34,32,32)',
        fontFamily: 'AkzidenzGroteskPro-Bold'
    },
    toolBoxFunctionTextDisableDialpadStyle: {
        fontSize: scaleFontSize(8),
        textAlign: 'center' as const,
        color: 'rgba(64,58,100, 0.2)',
        fontFamily: 'AkzidenzGroteskPro-Bold'
    },

    attendeesContainer: {
        ...commonStyles.attendeesContainer
    },

    attendeesTopContainer: {
        ...commonStyles.attendeesTopContainer
    },

    attendeesTeamsContainer: {
        ...commonStyles.attendeesContainer,
        backgroundColor: 'rgb(39,36,36)'
    },
    attendeesTeamsTopContainer: {
        ...commonStyles.attendeesTopContainer,
        backgroundColor: 'rgb(39,36,36)'
    },
    listContainerStyle: {
        flex: 1,
        paddingLeft: 20,
        paddingRight: 20,
        marginTop: 25
    },

    participantImageStyle: {
        height: 46,
        width: 46,
        borderRadius: 6
    },

    participantNameContainerStyle: {
        flexDirection: 'column' as const,
        justifyContent: 'flex-start' as const
    },

    pariticipantNameTextStyle: {
        ...commonStyles.pariticipantNameTextStyle
    },

    pariticipantPositionTextStyle: {
        ...commonStyles.pariticipantPositionTextStyle
    },

    pariticipantTeamsNameTextStyle: {
        ...commonStyles.pariticipantNameTextStyle,
        color: 'rgb(255,255,255)'
    },

    pariticipantTeamsPositionTextStyle: {
        ...commonStyles.pariticipantPositionTextStyle,
        color: 'rgb(157,151,151)'
    },

    participantItemContainerStyle: {
        ...commonStyles.participantItemContainerStyle
    },

    participantNameSectionStyle: {
        ...commonStyles.participantNameSectionStyle
    },

    participantTeamsItemContainerStyle: {
        ...commonStyles.participantItemContainerStyle,
        backgroundColor: 'rgb(37,33,33)'
    },

    participantTeamsNameSectionStyle: {
        ...commonStyles.participantItemContainerStyle,
        backgroundColor: 'rgb(37,33,33)'
    },

    backIconStyle: {
        width: 26,
        height: 16
    },

    addIconStyle: {
        height: 23,
        width: 23
    }
};
