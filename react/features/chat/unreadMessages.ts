import { MESSAGE_TYPE_REMOTE } from './constants';
import { IMessage } from './types';

/**
 * Whether a message received from another person still needs to be read.
 *
 * @param {Object} message - The message and its read status.
 * @returns {boolean}
 */
export function isUnreadChatMessage(message: Partial<IMessage> & { hasRead?: boolean; }): boolean {
    return message.messageType === MESSAGE_TYPE_REMOTE
        && !message.hasRead
        && !message.isFromServer
        && !message.isReaction
        && !message.fileMetadata
        && typeof message.message === 'string'
        && message.message.trim().length > 0;
}

/**
 * Reads the native newMessage flag using the event contract from 23feb2026.
 * Missing or false flags clear the indicator.
 *
 * @param {unknown} data - The native event payload.
 * @returns {boolean} The native unread status.
 */
export function getNativeChatUnreadStatus(data: unknown): boolean {
    if (!data || typeof data !== 'object') {
        return false;
    }

    const event = data as { newMessage?: unknown; };

    return event.newMessage === true;
}
