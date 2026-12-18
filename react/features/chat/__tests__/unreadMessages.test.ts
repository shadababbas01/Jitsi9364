import { AnyAction, Reducer } from 'redux';

import ReducerRegistry from '../../base/redux/ReducerRegistry';
import { ADD_MESSAGE, CLEAR_MESSAGES, CLOSE_CHAT, OPEN_CHAT, SET_FOCUSED_TAB } from '../actionTypes';
import { ChatTabs, MESSAGE_TYPE_ERROR, MESSAGE_TYPE_LOCAL, MESSAGE_TYPE_REMOTE } from '../constants';
import '../reducer';
import { getNativeChatUnreadStatus } from '../unreadMessages';

const reducer: Reducer<any, AnyAction> = ReducerRegistry._elements['features/chat'];
const incomingMessage = {
    type: ADD_MESSAGE,
    messageType: MESSAGE_TYPE_REMOTE,
    message: 'Hello',
    participantId: 'remote',
    hasRead: false
};

describe.each([ 'ReactNative', 'Gecko' ])('unread messages on %s', product => {
    const navigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');

    beforeAll(() => {
        Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { product } });
    });

    afterAll(() => {
        if (navigatorDescriptor) {
            Object.defineProperty(globalThis, 'navigator', navigatorDescriptor);
        } else {
            Reflect.deleteProperty(globalThis, 'navigator');
        }
    });

    it('starts at zero and counts the first incoming message before any message has been read', () => {
        const initial = reducer(undefined, { type: '@@INIT' });

        expect(initial.unreadMessagesCount).toBe(0);
        expect(reducer(initial, incomingMessage).unreadMessagesCount).toBe(1);
    });

    it.each([
        { messageType: MESSAGE_TYPE_LOCAL },
        { messageType: MESSAGE_TYPE_ERROR },
        { isReaction: true },
        { isFromServer: true },
        { fileMetadata: { fileId: 'file' } },
        { hasRead: true },
        { message: '' },
        { message: '   ' }
    ])('does not badge a message with %j', overrides => {
        const state = reducer(undefined, { ...incomingMessage, ...overrides });

        expect(state.unreadMessagesCount).toBe(0);
    });

    it('does not clear unread incoming messages when the local user sends a message', () => {
        const state = reducer(undefined, incomingMessage);
        const afterSend = reducer(state, {
            ...incomingMessage,
            messageType: MESSAGE_TYPE_LOCAL,
            hasRead: true
        });

        expect(afterSend.unreadMessagesCount).toBe(1);
    });

    it('clears on opening chat and keeps messages received while reading at zero', () => {
        const state = reducer(undefined, incomingMessage);
        const opened = reducer(state, { type: OPEN_CHAT });

        expect(opened.unreadMessagesCount).toBe(0);
        expect(reducer(opened, incomingMessage).unreadMessagesCount).toBe(0);
    });

    it('counts a new message after closing chat even if the chat tab remains selected', () => {
        let state = reducer(undefined, { type: SET_FOCUSED_TAB, tabId: ChatTabs.CHAT });

        state = reducer(state, { type: OPEN_CHAT });
        state = reducer(state, { type: CLOSE_CHAT });
        state = reducer(state, incomingMessage);

        expect(state.unreadMessagesCount).toBe(1);
    });

    it('keeps messages unread while viewing polls and clears them on returning to chat', () => {
        let state = reducer(undefined, { type: SET_FOCUSED_TAB, tabId: ChatTabs.POLLS });

        state = reducer(state, { type: OPEN_CHAT });
        state = reducer(state, incomingMessage);

        expect(state.unreadMessagesCount).toBe(1);

        state = reducer(state, { type: CLOSE_CHAT });
        state = reducer(state, { type: OPEN_CHAT });

        expect(state.unreadMessagesCount).toBe(1);
        expect(reducer(state, { type: SET_FOCUSED_TAB, tabId: ChatTabs.CHAT }).unreadMessagesCount).toBe(0);
    });

    it('clears stale counts with message history when leaving a call', () => {
        const state = reducer(reducer(undefined, incomingMessage), { type: CLEAR_MESSAGES });

        expect(state.messages).toEqual([]);
        expect(state.unreadMessagesCount).toBe(0);
        expect(reducer(state, incomingMessage).unreadMessagesCount).toBe(1);
    });

    it('preserves server origin so system messages remain distinguishable from people', () => {
        const state = reducer(undefined, { ...incomingMessage, isFromServer: true });

        expect(state.messages[0].isFromServer).toBe(true);
    });
});

describe('native chat unread events', () => {
    it.each([ { newMessage: true } ])('accepts an incoming unread event: %j', event => {
        expect(getNativeChatUnreadStatus(event)).toBe(true);
    });

    it.each([ false, { newMessage: false }, { newMessage: false, message: 'Already read' } ])(
        'honors a native read acknowledgement: %j', event => {
            expect(getNativeChatUnreadStatus(event)).toBe(false);
        });

    it.each([
        undefined, null, {}, 'false', 'true', 0, 1, true,
        { newMessage: 'false' }, { newMessage: 'true' },
        { message: '' }, { message: '   ' }, { message: 'Hello' },
        { message: 'My outgoing message', messageType: MESSAGE_TYPE_LOCAL },
        { message: 'Read message', hasRead: true },
        { message: 'Call started', isFromServer: true },
        { message: 'Reaction', isReaction: true }
    ])('ignores an event without an unread incoming message: %j', event => {
        expect(getNativeChatUnreadStatus(event)).toBe(false);
    });
});
