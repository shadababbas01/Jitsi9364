import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, ListRenderItemInfo, Text, TextStyle, TouchableOpacity, View, ViewStyle } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';

import { IReduxState } from '../../../app/types';
import Icon from '../../../base/icons/components/Icon';
import { IconSearch, IconUsers } from '../../../base/icons/svg';
import JitsiScreen from '../../../base/modal/components/JitsiScreen';
import { isLocalParticipantModerator } from '../../../base/participants/functions';
import BaseTheme from '../../../base/ui/components/BaseTheme.native';
import Input from '../../../base/ui/components/native/Input';
import { closeManageVisitors, promoteVisitor, removeVisitor, setVisitorAudio } from '../../actions';
import { IWebinarAudienceRow, getWebinarAudienceRows } from '../../functions';

import AudienceRow from './AudienceRow';
import styles, { WEBINAR_STATUS_COLORS } from './styles';

type AudienceFilter = 'all' | 'raised' | 'live';

/**
 * Row height used to tell the list the layout without measuring each row.
 */
const ROW_HEIGHT = 64;

/**
 * The filter tabs, in display order.
 */
const FILTERS: Array<{ color?: string; id: AudienceFilter; labelKey: string; sectionKey: string; }> = [
    { id: 'all', labelKey: 'webinar.filterAll', sectionKey: 'webinar.summaryAudience' },
    { color: WEBINAR_STATUS_COLORS.raised, id: 'raised', labelKey: 'webinar.summaryRaisedHands',
        sectionKey: 'webinar.summaryRaisedHands' },
    { color: WEBINAR_STATUS_COLORS.live, id: 'live', labelKey: 'webinar.summaryLiveMics',
        sectionKey: 'webinar.summaryLiveMics' }
];

/**
 * Tells whether a row belongs to a filter tab.
 *
 * @param {IWebinarAudienceRow} row - The row.
 * @param {AudienceFilter} filter - The filter.
 * @returns {boolean}
 */
function _matchesFilter(row: IWebinarAudienceRow, filter: AudienceFilter): boolean {
    if (filter === 'raised') {
        return row.hasRaisedHand;
    }
    if (filter === 'live') {
        return row.hasAudioAccess;
    }

    return true;
}

/**
 * Returns a row's stable list key.
 *
 * @param {IWebinarAudienceRow} row - The row.
 * @returns {string}
 */
function _keyExtractor(row: IWebinarAudienceRow): string {
    return row.id;
}

/**
 * Lays the list out from the fixed row height.
 *
 * @param {Array} _data - The list data.
 * @param {number} index - The row index.
 * @returns {Object}
 */
function _getItemLayout(_data: ArrayLike<IWebinarAudienceRow> | null | undefined, index: number) {
    return {
        index,
        length: ROW_HEIGHT,
        offset: ROW_HEIGHT * index
    };
}

/**
 * The presenter's webinar audience screen: raised hands, microphone grants, promotion and removal.
 *
 * @returns {JSX.Element}
 */
function ManageVisitorsScreen() {
    const { t } = useTranslation();
    const dispatch = useDispatch();
    const rows = useSelector(getWebinarAudienceRows);
    const canAct: boolean = useSelector((state: IReduxState) => isLocalParticipantModerator(state));
    const [ filter, setFilter ] = useState<AudienceFilter>('all');
    const [ search, setSearch ] = useState('');

    // The screen can be dismissed by the header or the back gesture: keep the panel state in step.
    useEffect(() => () => {
        dispatch(closeManageVisitors());
    }, []);

    const counts = useMemo(() => {
        return {
            all: rows.length,
            live: rows.filter(row => row.hasAudioAccess).length,
            raised: rows.filter(row => row.hasRaisedHand).length
        };
    }, [ rows ]);

    const visibleRows = useMemo(() => {
        const query = search.trim().toLowerCase();

        return rows.filter(row => _matchesFilter(row, filter)
            && (!query || row.name.toLowerCase().includes(query)));
    }, [ rows, filter, search ]);

    const onMicToggle = useCallback((id: string, allow: boolean) => {
        dispatch(setVisitorAudio(id, allow));
    }, []);
    const onPromote = useCallback((id: string) => {
        dispatch(promoteVisitor(id));
    }, []);
    const onRemove = useCallback((id: string) => {
        dispatch(removeVisitor(id));
    }, []);

    const renderItem = useCallback(({ item }: ListRenderItemInfo<IWebinarAudienceRow>): React.ReactElement => (
        <AudienceRow
            canAct = { canAct }
            onMicToggle = { onMicToggle }
            onPromote = { onPromote }
            onRemove = { onRemove }
            row = { item } />
    ), [ canAct ]);

    const activeFilter = FILTERS.find(({ id }) => id === filter) ?? FILTERS[0];
    const total = counts[filter];
    const sectionCount = visibleRows.length === total ? `${total}` : `${visibleRows.length} / ${total}`;
    const emptyKey = rows.length ? 'webinar.noSearchResults' : 'webinar.noVisitors';

    return (
        <JitsiScreen style = { styles.audienceScreen }>
            <View style = { styles.header as ViewStyle }>
                <Icon
                    color = { BaseTheme.palette.icon01 }
                    size = { 20 }
                    src = { IconUsers } />
                <Text
                    accessibilityRole = 'header'
                    style = { styles.headerTitle as TextStyle }>
                    { t('webinar.manageVisitorsTitle') }
                </Text>
                { counts.all > 0 && (
                    <View style = { styles.countPill }>
                        <Text style = { styles.countPillText as TextStyle }>{ counts.all }</Text>
                    </View>
                ) }
            </View>
            <Input
                accessibilityLabel = { t('webinar.searchPlaceholder') }
                clearable = { true }
                customStyles = {{ container: styles.searchContainer }}
                icon = { IconSearch }
                onChange = { setSearch }
                placeholder = { t('webinar.searchPlaceholder') }
                value = { search } />
            <View
                accessibilityRole = 'tablist'
                style = { styles.filterTabs as ViewStyle }>
                { FILTERS.map(({ color, id, labelKey }) => {
                    const isActive = id === filter;

                    return (
                        <TouchableOpacity
                            accessibilityRole = 'tab'
                            accessibilityState = {{ selected: isActive }}
                            key = { id }

                            // eslint-disable-next-line react/jsx-no-bind
                            onPress = { () => setFilter(id) }
                            style = { [
                                styles.filterTab,
                                isActive && { borderColor: color ?? BaseTheme.palette.action01 }
                            ] as ViewStyle[] }>
                            <Text
                                style = { [
                                    styles.filterTabText,
                                    isActive && styles.filterTabTextActive,
                                    isActive && color && { color }
                                ] as TextStyle[] }>
                                { `${t(labelKey)} (${counts[id]})` }
                            </Text>
                        </TouchableOpacity>
                    );
                }) }
            </View>
            <Text style = { styles.sectionLabel as TextStyle }>
                { `${t(activeFilter.sectionKey)} (${sectionCount})` }
            </Text>
            <FlatList
                ListEmptyComponent = { <Text style = { styles.emptyText as TextStyle }>{ t(emptyKey) }</Text> }
                data = { visibleRows }
                getItemLayout = { _getItemLayout }
                initialNumToRender = { 15 }
                keyExtractor = { _keyExtractor }
                keyboardShouldPersistTaps = 'handled'
                maxToRenderPerBatch = { 20 }
                renderItem = { renderItem }
                windowSize = { 7 } />
        </JitsiScreen>
    );
}

export default ManageVisitorsScreen;
