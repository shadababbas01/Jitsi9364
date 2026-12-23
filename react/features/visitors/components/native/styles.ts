import BaseTheme from '../../../base/ui/components/BaseTheme.native';

/**
 * Tokens of the Melp popup design system (see the Android "Sign out" popup) used by the viewer join prompt.
 */
export const JOIN_SHEET_COLORS = {
    border: '#2E2E2E',
    handle: '#D6DBE1',
    onPrimary: '#FFFFFF',
    primary: '#EE4136',
    secondaryText: '#2E2E2E',
    surface: '#FFFFFF',
    text: '#222020'
};

/**
 * The host app's Poppins family, registered with React Native by the Android SDK.
 */
export const JOIN_SHEET_FONT = 'Poppins';

/**
 * Text in the popup scales with the system font size up to this factor, as in the host app.
 */
export const JOIN_SHEET_MAX_FONT_SCALE = 1.3;

/**
 * The styles of the feature visitors.
 */
export default {

    joinSheet: {
        backgroundColor: JOIN_SHEET_COLORS.surface,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingBottom: 16,
        paddingHorizontal: 24
    },

    joinSheetBackdrop: {
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        flex: 1,
        justifyContent: 'flex-end'
    },

    joinSheetButton: {
        alignItems: 'center',
        borderRadius: 8,
        flex: 1,
        justifyContent: 'center',
        minHeight: 48,
        paddingHorizontal: 8,
        paddingVertical: 6
    },

    joinSheetButtonGap: {
        width: 8
    },

    joinSheetButtonPrimary: {
        backgroundColor: JOIN_SHEET_COLORS.primary
    },

    joinSheetButtonPrimaryText: {
        color: JOIN_SHEET_COLORS.onPrimary,
        fontFamily: JOIN_SHEET_FONT,
        fontSize: 13,
        fontWeight: '600',
        textAlign: 'center'
    },

    joinSheetButtonSecondary: {
        backgroundColor: JOIN_SHEET_COLORS.surface,
        borderColor: JOIN_SHEET_COLORS.border,
        borderWidth: 1.5
    },

    joinSheetButtonSecondaryText: {
        color: JOIN_SHEET_COLORS.secondaryText,
        fontFamily: JOIN_SHEET_FONT,
        fontSize: 13,
        fontWeight: '600',
        textAlign: 'center'
    },

    joinSheetButtons: {
        flexDirection: 'row',
        marginTop: 24
    },

    joinSheetDescription: {
        color: JOIN_SHEET_COLORS.text,
        fontFamily: JOIN_SHEET_FONT,
        fontSize: 12,
        fontWeight: '400',
        marginTop: 8
    },

    joinSheetHandle: {
        alignSelf: 'center',
        backgroundColor: JOIN_SHEET_COLORS.handle,
        borderRadius: 2,
        height: 4,
        marginTop: 8,
        width: 36
    },

    joinSheetTitle: {
        color: JOIN_SHEET_COLORS.text,
        fontFamily: JOIN_SHEET_FONT,
        fontSize: 15,
        fontWeight: '600',
        marginTop: 16
    },

    hangupButton: {
        marginTop: BaseTheme.spacing[3],
        width: 240
    },

    visitorsQueue: {
        alignItems: 'center',
        display: 'flex',
        justifyContent: 'center',
        height: '100%',
        width: '100%',
    },

    visitorsQueueTitle: {
        ...BaseTheme.typography.heading5,
        color: BaseTheme.palette.text01,
        marginBottom: BaseTheme.spacing[3],
        textAlign: 'center'
    },
};
