import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Text, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { connect, useSelector } from 'react-redux';

import { IReduxState } from '../../../app/types';
import { ASPECT_RATIO_WIDE } from '../../../base/responsive-ui/constants';
import { getConferenceName } from '../../../base/conference/functions';
import ConnectionStatusLabel from '../../../conference/components/native/ConnectionStatusLabel';
import PictureInPictureButton from '../../../mobile/picture-in-picture/components/PictureInPictureButton';
import { isRoomNameEnabled } from '../../../prejoin/functions.native';
import { isToolboxVisible } from '../../../toolbox/functions.native';
import WebinarTitleParticipantsCount from '../../../webinar/components/native/WebinarTitleParticipantsCount';
import { isWorkshopVisitor } from '../../../webinar/functions';

import styles, { SIDE_TOOLBAR_TOP, SIDE_TOOLBAR_TOP_LANDSCAPE, TITLE_BAR_PADDING_TOP } from './styles';

interface IProps {
    /**
     * Creates a function to be invoked when the onPress of the touchables are
     * triggered.
     */
    _createOnPress: Function;

    /**
     * Whether the local participant is a webinar viewer, who sees the participant count at the right of the name.
     */
    _isWebinarViewer: boolean;

    /**
     * Name of the meeting we're currently in.
     */
    _meetingName: string;

    /**
     * Whether displaying the current room name is enabled or not.
     */
    _roomNameEnabled: boolean;

    /**
     * True if the navigation bar should be visible.
     */
    _visible: boolean;
}

/**
 * Implements a navigation bar component that is rendered on top of the
 * conference screen.
 *
 * @param {IProps} props - The React props passed to this component.
 * @returns {JSX.Element}
 */
const TitleBar = (props: IProps) => {
    const { _visible } = props;
    const visibility = useRef(new Animated.Value(_visible ? 1 : 0)).current;

    useEffect(() => {
        Animated.timing(visibility, {
            toValue: _visible ? 1 : 0,
            duration: 200,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true
        }).start();
    }, [ _visible, visibility ]);

    const animatedStyle = useMemo(() => ({
        opacity: visibility,
        transform: [
            {
                translateY: visibility.interpolate({
                    inputRange: [ 0, 1 ],
                    outputRange: [ -24, 0 ]
                })
            }
        ]
    }), [ visibility ]);

    const { aspectRatio } = useSelector((state: IReduxState) => state['features/base/responsive-ui']);
    const isLandscape = aspectRatio === ASPECT_RATIO_WIDE;
    const insets = useSafeAreaInsets();

    // The title bar and the side toolbar are both laid out from the top of the conference: the side toolbar at a
    // fixed offset, the title bar below the safe area inset and its own padding. Shift the picture-in-picture button
    // so its top sits at exactly the side toolbar's offset, level with the chat button opposite it.
    const sideToolbarTop = isLandscape ? SIDE_TOOLBAR_TOP_LANDSCAPE : SIDE_TOOLBAR_TOP;
    const pipAlignment = {
        marginTop: sideToolbarTop - insets.top - TITLE_BAR_PADDING_TOP
    };

    const titleBarRoundButton = isLandscape ? {
        iconStyle: {
            ...styles.titleBarRoundButton.iconStyle,
            fontSize: 18
        },
        style: {
            ...styles.titleBarRoundButton.style,
            height: 40,
            width: 40,
            borderRadius: 20
        },
        underlayColor: 'transparent'
    } : styles.titleBarRoundButton;

    return (
        <Animated.View
            pointerEvents = { _visible ? 'box-none' : 'none' }
            style = { [ styles.titleBarWrapper, animatedStyle ] as ViewStyle[] }>
            <View style = { [ styles.titleBarLeft, pipAlignment ] as ViewStyle[] }>
                <PictureInPictureButton styles = { titleBarRoundButton } />
            </View>
            <View
                pointerEvents = 'box-none'
                style = { styles.titleBarCenter as ViewStyle }>
                {
                    // A webinar viewer sees the participant count at the right of the name.
                    props._isWebinarViewer
                        ? <View
                            pointerEvents = 'box-none'
                            style = { styles.meetingNameRow as ViewStyle }>
                            {
                                props._roomNameEnabled
                                && <Text
                                    adjustsFontSizeToFit = { true }
                                    allowFontScaling = { false }
                                    minimumFontScale = { 0.7 }
                                    numberOfLines = { 1 }
                                    style = { [ styles.meetingName, styles.meetingNameBesideCount ] }>
                                    { props._meetingName }
                                </Text>
                            }
                            <WebinarTitleParticipantsCount />
                        </View>
                        : props._roomNameEnabled
                            && <Text
                                adjustsFontSizeToFit = { true }
                                allowFontScaling = { false }
                                minimumFontScale = { 0.7 }
                                numberOfLines = { 1 }
                                style = { styles.meetingName }>
                                { props._meetingName }
                            </Text>
                }
                <ConnectionStatusLabel />
                <View style = { styles.titleBarLabels as ViewStyle }>
                    {/* eslint-disable-next-line react/jsx-no-bind */}
                    {/* <Labels createOnPress = { props._createOnPress } /> */}
                </View>
            </View>
            <View style = { styles.titleBarRightSpacer as ViewStyle } />
        </Animated.View>
    );
};

/**
 * Maps part of the Redux store to the props of this component.
 *
 * @param {Object} state - The Redux state.
 * @returns {IProps}
 */
function _mapStateToProps(state: IReduxState) {
    return {
        _isWebinarViewer: isWorkshopVisitor(state),
        _meetingName: getConferenceName(state),
        _roomNameEnabled: isRoomNameEnabled(state),
        _visible: isToolboxVisible(state)
    };
}

export default connect(_mapStateToProps)(TitleBar);
