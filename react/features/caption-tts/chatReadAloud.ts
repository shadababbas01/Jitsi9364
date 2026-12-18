import { MESSAGE_TYPE_REMOTE } from '../chat/constants';

/**
 * The parts of an {@code ADD_MESSAGE} action which decide whether it is read aloud.
 */
export interface IReadAloudCandidate {
    fileMetadata?: unknown;
    isFromServer?: boolean;
    isReaction?: boolean;
    message?: unknown;
    messageType?: string;
}

/**
 * Whether a chat message is somebody talking to the local user and so should be read aloud: only what another
 * participant typed or dictated. The local echo, reactions, shared files and anything the server itself sent (its
 * plan-duration announcement, system notices) are not.
 *
 * @param {IReadAloudCandidate} action - The {@code ADD_MESSAGE} action.
 * @returns {boolean}
 */
export function isChatMessageReadAloudCandidate(action: IReadAloudCandidate): boolean {
    const text = typeof action.message === 'string' ? action.message.trim() : '';

    return action.messageType === MESSAGE_TYPE_REMOTE
        && !action.isFromServer
        && !action.isReaction
        && !action.fileMetadata
        && Boolean(text);
}
