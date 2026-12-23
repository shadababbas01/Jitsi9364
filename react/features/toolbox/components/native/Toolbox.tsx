import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, View, ViewStyle } from 'react-native';
import { Edge, SafeAreaView } from 'react-native-safe-area-context';
import { connect, shallowEqual, useSelector } from 'react-redux';

import { IReduxState, IStore } from '../../../app/types';
import ColorSchemeRegistry from '../../../base/color-scheme/ColorSchemeRegistry';
import Platform from '../../../base/react/Platform.native';
import { ASPECT_RATIO_WIDE } from '../../../base/responsive-ui/constants';
import AudioDeviceToggleButton from '../../../mobile/audio-mode/components/AudioDeviceToggleButton';
import { isSpeakerSelected } from '../../../mobile/audio-mode/functions';
import LiveSpeechTranslationButton from '../../../subtitles/components/native/LiveSpeechTranslationButton';
import { iAmVisitor } from '../../../visitors/functions';
import { isWorkshopVisitor } from '../../../webinar/functions';
import { customButtonPressed } from '../../actions.native';
import { getVisibleNativeButtons, getVisitorModeButtons, isToolboxVisible } from '../../functions.native';
import { useNativeToolboxButtons } from '../../hooks.native';
import { IToolboxNativeButton } from '../../types';

import RaiseHandButton from './RaiseHandButton';
import styles from './styles';

/**
 * The type of {@link Toolbox}'s React {@code Component} props.
 */
interface IProps {

    /**
     * Whether we are in visitors mode.
     */
    _iAmVisitor: boolean;

    /**
     * Whether the local participant is a webinar viewer, who gets raise hand and live speech translation in the
     * toolbar. Presenters keep the regular toolbar.
     */
    _isWebinarViewer: boolean;

    /**
     * Whether the call is coming out of the phone's loudspeaker.
     */
    _speakerOn: boolean;

    /**
     * Whether local video is muted.
     */
    _videoMuted: boolean;

    /**
     * The color-schemed stylesheet of the feature.
     */
    _styles: any;

    /**
     * The indicator which determines whether the toolbox is visible.
     */
    _visible: boolean;

    /**
     * Redux store dispatch method.
     */
    dispatch: IStore['dispatch'];
}

/**
 * How many toolbar buttons fit at full size on a narrow phone.
 */
const MAX_BUTTONS_AT_FULL_SIZE = 5;

/**
 * Implements the conference Toolbox on React Native.
 *
 * @param {Object} props - The props of the component.
 * @returns {React$Element}
 */
function Toolbox(props: IProps) {
    const {
        _iAmVisitor,
        _isWebinarViewer,
        _speakerOn,
        _videoMuted,
        _styles,
        _visible,
        dispatch
    } = props;
    const visibility = useRef(new Animated.Value(_visible ? 1 : 0)).current;
    const [shouldRender, setShouldRender] = useState(_visible);

    useEffect(() => {
        if (_visible) {
            setShouldRender(true);
        }

        Animated.timing(visibility, {
            toValue: _visible ? 1 : 0,
            duration: 200,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true
        }).start(() => {
            if (!_visible) {
                setShouldRender(false);
            }
        });
    }, [_visible, visibility]);

    const animatedStyle = useMemo(() => ({
        opacity: visibility,
        transform: [
            {
                translateY: visibility.interpolate({
                    inputRange: [0, 1],
                    outputRange: [48, 0]
                })
            }
        ]
    }), [visibility]);

    const { clientWidth, aspectRatio } = useSelector((state: IReduxState) => state['features/base/responsive-ui']);
    const isLandscape = aspectRatio === ASPECT_RATIO_WIDE;
    const { customToolbarButtons } = useSelector((state: IReduxState) => state['features/base/config']);
    const toolbarBackgroundColor = useSelector((state: IReduxState) => state['features/base/config'].toolbarConfig?.backgroundColor);
    const {
        mainToolbarButtonsThresholds,
        toolbarButtons
    } = useSelector((state: IReduxState) => state['features/toolbox']);

    const allButtons = useNativeToolboxButtons(customToolbarButtons);
    const visitorButtons = useSelector(getVisitorModeButtons, shallowEqual);

    const { mainMenuButtons, overflowMenuButtons } = getVisibleNativeButtons({
        allButtons,
        clientWidth,
        iAmVisitor: _iAmVisitor,
        mainToolbarButtonsThresholds,
        toolbarButtons,
        visitorButtons
    });

    const bottomEdge = Platform.OS === 'ios' && _visible;
    const {
        buttonStylesBorderless,
        hangupButtonStyles
    } = _styles;
    const style = {
        ...styles.toolbox,
        ...(isLandscape ? {
            paddingVertical: 4,
            paddingHorizontal: 8,
            borderRadius: 24,
            maxWidth: 420
        } : {})
    };

    // Allow overriding the toolbox background color from config (configOverwrite/overwriteConfig).
    if (toolbarBackgroundColor) {
        style.backgroundColor = toolbarBackgroundColor as any;
    }

    // We have only hangup and raisehand button in _iAmVisitor mode
    if (_iAmVisitor) {
        style.justifyContent = 'center';
    }

    // A webinar viewer has fewer buttons: the pill hugs them instead of spreading them across a fixed width.
    if (_isWebinarViewer) {
        Object.assign(style, {
            maxWidth: '96%',
            width: undefined
        });
    }

    const allVisibleButtons = [...(mainMenuButtons || []), ...(overflowMenuButtons || [])];
    const pick = (key: string) => allVisibleButtons.find(button => button.key === key);
    const orderedButtons = [
        _isWebinarViewer && {
            key: 'raisehand',
            Content: RaiseHandButton
        } as IToolboxNativeButton,
        pick('overflowmenu'),
        pick('camera'),
        {
            key: 'audioroute',
            Content: AudioDeviceToggleButton
        } as IToolboxNativeButton,
        pick('microphone'),
        _isWebinarViewer && {
            key: 'livetranslation',
            Content: LiveSpeechTranslationButton
        } as IToolboxNativeButton,
        pick('hangup')
    ].filter(Boolean) as IToolboxNativeButton[];

    // A webinar adds raise hand and live speech translation; smaller buttons keep the pill within narrow phones.
    const isCrowded = orderedButtons.length > MAX_BUTTONS_AT_FULL_SIZE;
    const isVeryCrowded = orderedButtons.length > MAX_BUTTONS_AT_FULL_SIZE + 1;
    const iconSize = isVeryCrowded ? 23 : isLandscape || isCrowded ? 25 : 27;
    const buttonSize = isVeryCrowded ? 42 : isLandscape ? 48 : isCrowded ? 46 : 50;
    const buttonRadius = buttonSize / 2;
    const buttonMarginHorizontal = isVeryCrowded ? 3 : isLandscape ? 5 : isCrowded ? 4 : 6;

    const baseButtonStyle = {
        ...buttonStylesBorderless.style,
        height: buttonSize,
        width: buttonSize,
        borderRadius: buttonRadius,
        marginHorizontal: buttonMarginHorizontal
    };

    const darkCircleStyles = {
        ...buttonStylesBorderless,
        iconStyle: {
            ...buttonStylesBorderless.iconStyle,
            fontSize: iconSize
        },
        style: {
            ...baseButtonStyle,
            backgroundColor: 'rgba(72, 72, 74, 0.85)'
        }
    };
    const whiteCircleStyles = {
        ...buttonStylesBorderless,
        iconStyle: {
            ...buttonStylesBorderless.iconStyle,
            color: '#0B0B0C',
            fontSize: iconSize
        },
        style: {
            ...baseButtonStyle,
            backgroundColor: '#ffff'
        }
    };
    const whiteCircleStylesMutedMic = {
        ...buttonStylesBorderless,
        iconStyle: {
            ...buttonStylesBorderless.iconStyle,
            fontSize: iconSize
        },
        style: {
            ...baseButtonStyle,
            backgroundColor: '#ffff'
        }
    };
    const dynamicHangupStyles = {
        ...hangupButtonStyles,
        iconStyle: {
            ...hangupButtonStyles.iconStyle,
            fontSize: iconSize
        },
        style: {
            ...hangupButtonStyles.style,
            ...baseButtonStyle,
            backgroundColor: '#FF3B30'
        }
    };
    const audiorouteUsesWhiteBg = _speakerOn;

    const renderToolboxButtons = () => {
        if (!orderedButtons.length) {
            return;
        }

        return (
            <>
                {
                    orderedButtons.map(({ Content, key, text, ...rest }: IToolboxNativeButton) => (
                        <Content
                            {...rest}
                            /* eslint-disable react/jsx-no-bind */
                            handleClick={() => dispatch(customButtonPressed(key, text))}
                            isToolboxButton={true}
                            key={key}
                            toggledStyles={
                                // Raised hand and running live speech translation read like the speaker button: a white
                                // circle with a black icon.
                                key === 'raisehand' || key === 'livetranslation'
                                    ? whiteCircleStyles
                                    : key === 'microphone'
                                        ? whiteCircleStylesMutedMic
                                        : undefined
                            }
                            styles={
                                key === 'hangup'
                                    ? dynamicHangupStyles
                                    : key === 'raisehand'
                                        ? darkCircleStyles
                                        : key === 'audioroute'
                                            ? audiorouteUsesWhiteBg ? whiteCircleStyles : darkCircleStyles
                                            : key === 'camera'
                                                ? _videoMuted ? darkCircleStyles : whiteCircleStyles
                                                : darkCircleStyles
                            } />
                    ))
                }
            </>
        );
    };

    if (!shouldRender) {
        return null;
    }

    return (
        <Animated.View
            pointerEvents={_visible ? 'box-none' : 'none'}
            style={[styles.toolboxContainer, isLandscape && { marginVertical: 6 }, animatedStyle] as ViewStyle[]}>
            <SafeAreaView
                accessibilityRole='toolbar'
                edges={[bottomEdge && 'bottom'].filter(Boolean) as Edge[]}
                pointerEvents='box-none'
                style={styles.toolboxSafeArea as ViewStyle}>
                <View style={style as ViewStyle}>
                    {renderToolboxButtons()}
                </View>
            </SafeAreaView>
        </Animated.View>
    );
}

/**
 * Maps parts of the redux state to {@link Toolbox} (React {@code Component})
 * props.
 *
 * @param {Object} state - The redux state of which parts are to be mapped to
 * {@code Toolbox} props.
 * @private
 * @returns {IProps}
 */
function _mapStateToProps(state: IReduxState) {
    return {
        _iAmVisitor: iAmVisitor(state),
        _isWebinarViewer: isWorkshopVisitor(state),
        _speakerOn: isSpeakerSelected(state),
        _videoMuted: Boolean(state['features/base/media']?.video?.muted),
        _styles: ColorSchemeRegistry.get(state, 'Toolbox'),
        _visible: isToolboxVisible(state),
    };
}

export default connect(_mapStateToProps)(Toolbox);
