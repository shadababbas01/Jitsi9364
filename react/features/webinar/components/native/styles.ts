import BaseTheme from '../../../base/ui/components/BaseTheme.native';

/**
 * The minimum touch target for icon buttons, in dp.
 */
const TOUCH_TARGET = 48;

/**
 * The status colors of the audience panel, taken from the theme: amber for a raised hand, green for a live
 * microphone, red for removal.
 */
export const WEBINAR_STATUS_COLORS = {
    danger: BaseTheme.palette.actionDanger,
    live: BaseTheme.palette.success01,
    raised: BaseTheme.palette.warning01
};

/**
 * The styles of the native webinar components.
 */
export default {
    actionButton: {
        alignItems: 'center',
        borderRadius: BaseTheme.shape.borderRadius,
        height: TOUCH_TARGET,
        justifyContent: 'center',
        width: TOUCH_TARGET
    },

    audienceScreen: {
        backgroundColor: BaseTheme.palette.ui01,
        flex: 1
    },

    avatarContainer: {
        marginRight: BaseTheme.spacing[2]
    },

    countPill: {
        backgroundColor: BaseTheme.palette.ui03,
        borderRadius: BaseTheme.shape.borderRadius,
        marginLeft: BaseTheme.spacing[2],
        paddingHorizontal: BaseTheme.spacing[2],
        paddingVertical: 2
    },

    countPillText: {
        ...BaseTheme.typography.labelBold,
        color: BaseTheme.palette.text01
    },

    emptyText: {
        ...BaseTheme.typography.bodyShortRegular,
        color: BaseTheme.palette.text02,
        paddingVertical: BaseTheme.spacing[5],
        textAlign: 'center'
    },

    filterTab: {
        alignItems: 'center',
        borderColor: BaseTheme.palette.ui03,
        borderRadius: BaseTheme.shape.borderRadius,
        borderWidth: 1,
        justifyContent: 'center',
        marginRight: BaseTheme.spacing[2],
        minHeight: TOUCH_TARGET - 12,
        paddingHorizontal: BaseTheme.spacing[3]
    },

    filterTabText: {
        ...BaseTheme.typography.labelBold,
        color: BaseTheme.palette.text02
    },

    filterTabTextActive: {
        color: BaseTheme.palette.text01
    },

    filterTabs: {
        flexDirection: 'row',
        paddingHorizontal: BaseTheme.spacing[3],
        paddingVertical: BaseTheme.spacing[2]
    },

    header: {
        alignItems: 'center',
        flexDirection: 'row',
        paddingHorizontal: BaseTheme.spacing[3],
        paddingTop: BaseTheme.spacing[3]
    },

    headerTitle: {
        ...BaseTheme.typography.heading6,
        color: BaseTheme.palette.text01,
        marginLeft: BaseTheme.spacing[2]
    },

    promoteButton: {
        alignItems: 'center',
        backgroundColor: BaseTheme.palette.action01,
        borderRadius: BaseTheme.shape.borderRadius,
        justifyContent: 'center',
        marginLeft: BaseTheme.spacing[1],
        minHeight: TOUCH_TARGET - 12,
        paddingHorizontal: BaseTheme.spacing[2]
    },

    promoteButtonText: {
        ...BaseTheme.typography.labelBold,
        color: BaseTheme.palette.text01
    },

    row: {
        alignItems: 'center',
        flexDirection: 'row',
        minHeight: 64,
        paddingHorizontal: BaseTheme.spacing[3]
    },

    rowActions: {
        alignItems: 'center',
        flexDirection: 'row'
    },

    rowInfo: {
        flex: 1,
        marginRight: BaseTheme.spacing[1]
    },

    rowName: {
        ...BaseTheme.typography.bodyShortBold,
        color: BaseTheme.palette.text01
    },

    rowStatus: {
        alignItems: 'center',
        flexDirection: 'row',
        marginTop: 2
    },

    rowStatusText: {
        ...BaseTheme.typography.labelRegular,
        marginLeft: BaseTheme.spacing[1]
    },

    searchContainer: {
        marginHorizontal: BaseTheme.spacing[3],
        marginTop: BaseTheme.spacing[3]
    },

    sectionLabel: {
        ...BaseTheme.typography.labelBold,
        color: BaseTheme.palette.text02,
        paddingHorizontal: BaseTheme.spacing[3],
        paddingVertical: BaseTheme.spacing[2],
        textTransform: 'uppercase'
    },

    statusDot: {
        borderColor: BaseTheme.palette.ui01,
        borderRadius: 6,
        borderWidth: 2,
        bottom: 0,
        height: 12,
        position: 'absolute',
        right: 0,
        width: 12
    },

    visitorsQueueOverlay: {
        backgroundColor: BaseTheme.palette.uiBackground,
        bottom: 0,
        left: 0,
        position: 'absolute',
        right: 0,
        top: 0
    }
};
