import { MESSAGE_TYPE_LOCAL, MESSAGE_TYPE_REMOTE } from '../../chat/constants';
import { isChatMessageReadAloudCandidate } from '../chatReadAloud';

const remote = (overrides: Object = {}) => ({
    message: 'hello there',
    messageType: MESSAGE_TYPE_REMOTE,
    participantId: 'abc123',
    ...overrides
});

describe('isChatMessageReadAloudCandidate', () => {
    it('reads out what another participant typed', () => {
        expect(isChatMessageReadAloudCandidate(remote())).toBe(true);
    });

    it('reads out a visitor message', () => {
        expect(isChatMessageReadAloudCandidate(remote({ isFromVisitor: true }))).toBe(true);
    });

    it('skips a message the server sent', () => {
        expect(isChatMessageReadAloudCandidate(remote({
            isFromServer: true,
            message: 'This call is limited to 300 seconds.'
        }))).toBe(false);
    });

    it('skips the local echo, reactions, shared files and empty text', () => {
        expect(isChatMessageReadAloudCandidate(remote({ messageType: MESSAGE_TYPE_LOCAL }))).toBe(false);
        expect(isChatMessageReadAloudCandidate(remote({ isReaction: true }))).toBe(false);
        expect(isChatMessageReadAloudCandidate(remote({ fileMetadata: { fileId: 'f' } }))).toBe(false);
        expect(isChatMessageReadAloudCandidate(remote({ message: '   ' }))).toBe(false);
    });
});
