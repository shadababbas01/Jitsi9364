const { EventEmitter } = require('events');
const { readFileSync } = require('fs');
const ts = require('typescript');
const { runInNewContext } = require('vm');
const streamingStatusChanged = jest.fn((jitsiTrack, streamingStatus) => ({
    type: 'TRACK_UPDATED',
    track: { jitsiTrack, streamingStatus }
}));
const events = {
    TRACK_AUDIO_LEVEL_CHANGED: 'audio-level',
    TRACK_STREAMING_STATUS_CHANGED: 'streaming-status'
};

/**
 * Loads the real component with its native UI dependencies stubbed for the node test environment.
 * Tests exercise its lifecycle and event handlers without mounting a native video surface.
 *
 * @param {string} relativePath - Path to the component from this test.
 * @returns {Object} The unconnected component class.
 */
function loadComponent(relativePath: string) {
    const source = readFileSync((require as any).resolve(relativePath), 'utf8');
    const { outputText } = ts.transpileModule(source, {
        compilerOptions: {
            esModuleInterop: true,
            jsx: ts.JsxEmit.React,
            module: ts.ModuleKind.CommonJS,
            target: ts.ScriptTarget.ES2020
        }
    });
    const componentModule = { exports: {} as any };
    const dependencies = {
        __esModule: true,
        default: {},
        AVATAR_SIZE: 50,
        connect: () => (component: any) => component,
        JitsiTrackEvents: events,
        trackStreamingStatusChanged: streamingStatusChanged
    };
    const requireDependency = (name: string) => name === 'react' ? require('react') : dependencies;

    runInNewContext(outputText, {
        clearTimeout,
        exports: componentModule.exports,
        module: componentModule,
        require: requireDependency,
        setTimeout
    });

    return componentModule.exports.default;
}

/**
 * Creates an independently identifiable Jitsi track which can emit streaming status events.
 *
 * @param {string} sourceName - The optional source name advertised during signaling.
 * @param {boolean} local - Whether the track belongs to the local participant.
 * @returns {Object} A Redux track and its event-capable Jitsi track.
 */
function createTrack(sourceName?: string, local = false) {
    const emitter = new EventEmitter();
    const jitsiTrack = {
        getSourceName: jest.fn(() => sourceName),
        getTrackStreamingStatus: jest.fn(() => 'active'),
        on: jest.fn(emitter.on.bind(emitter)),
        off: jest.fn(emitter.off.bind(emitter)),
        emit: emitter.emit.bind(emitter)
    };

    return { jitsiTrack, local };
}

describe.each([
    [ 'thumbnail', '../../../filmstrip/components/native/Thumbnail.tsx' ],
    [ 'large video', '../../../large-video/components/LargeVideo.native.tsx' ]
])('%s streaming status', (_name, file) => {
    const Component = loadComponent(file);
    let component: any;

    beforeEach(() => {
        jest.clearAllMocks();
        component = new Component({ dispatch: jest.fn(), _audioMuted: true, _speakingFromAudioLevel: false });
    });

    afterEach(() => {
        component.componentWillUnmount();
    });

    const updateTrack = (track?: ReturnType<typeof createTrack>) => {
        const previousProps = component.props;

        component.props = { ...previousProps, _videoTrack: track };
        component.componentDidUpdate(previousProps);
    };

    it('initializes a remote track already present on mount', () => {
        const track = createTrack('remote-v0');

        component.props = { ...component.props, _videoTrack: track };
        component.componentDidMount();

        expect(track.jitsiTrack.on).toHaveBeenCalledTimes(1);
        expect(streamingStatusChanged).toHaveBeenCalledWith(track.jitsiTrack, 'active');
    });

    it('initializes the first remote track even before its source name is available', () => {
        const track = createTrack();

        component.componentDidMount();
        updateTrack(track);

        expect(track.jitsiTrack.on).toHaveBeenCalledTimes(1);
        expect(streamingStatusChanged).toHaveBeenCalledWith(track.jitsiTrack, 'active');
    });

    it('transfers the listener to a replacement track with the same source name', () => {
        const oldTrack = createTrack('remote-v0');
        const newTrack = createTrack('remote-v0');

        updateTrack(oldTrack);
        updateTrack(newTrack);
        streamingStatusChanged.mockClear();

        oldTrack.jitsiTrack.emit(events.TRACK_STREAMING_STATUS_CHANGED, oldTrack.jitsiTrack, 'inactive');
        expect(streamingStatusChanged).not.toHaveBeenCalled();

        newTrack.jitsiTrack.emit(events.TRACK_STREAMING_STATUS_CHANGED, newTrack.jitsiTrack, 'active');
        expect(streamingStatusChanged).toHaveBeenCalledWith(newTrack.jitsiTrack, 'active');
        expect(oldTrack.jitsiTrack.off).toHaveBeenCalledTimes(1);
        expect(newTrack.jitsiTrack.on).toHaveBeenCalledTimes(1);
    });

    it('initializes a replacement with a different source name', () => {
        const oldTrack = createTrack('first-v0');
        const newTrack = createTrack('second-v0');

        updateTrack(oldTrack);
        updateTrack(newTrack);

        expect(oldTrack.jitsiTrack.off).toHaveBeenCalledTimes(1);
        expect(newTrack.jitsiTrack.on).toHaveBeenCalledTimes(1);
        expect(streamingStatusChanged).toHaveBeenCalledWith(newTrack.jitsiTrack, 'active');
    });

    it('does not add duplicate listeners when Redux updates the same Jitsi track', () => {
        const track = createTrack('remote-v0');

        updateTrack(track);
        updateTrack({ ...track });

        expect(track.jitsiTrack.on).toHaveBeenCalledTimes(1);
        expect(track.jitsiTrack.off).not.toHaveBeenCalled();
    });

    it('preserves an inactive status instead of forcing video to display', () => {
        const track = createTrack();

        track.jitsiTrack.getTrackStreamingStatus.mockReturnValue('inactive');
        updateTrack(track);

        expect(streamingStatusChanged).toHaveBeenCalledWith(track.jitsiTrack, 'inactive');
    });

    it('does not subscribe to local video tracks', () => {
        const track = createTrack(undefined, true);

        updateTrack(track);

        expect(track.jitsiTrack.on).not.toHaveBeenCalled();
        expect(streamingStatusChanged).not.toHaveBeenCalled();
    });

    it('removes the remote listener when switching to local video', () => {
        const remoteTrack = createTrack('video-v0');
        const localTrack = createTrack('video-v0', true);

        updateTrack(remoteTrack);
        updateTrack(localTrack);

        expect(remoteTrack.jitsiTrack.off).toHaveBeenCalledTimes(1);
        expect(localTrack.jitsiTrack.on).not.toHaveBeenCalled();
    });

    it('removes the listener when the video track is removed', () => {
        const track = createTrack('remote-v0');

        updateTrack(track);
        updateTrack(undefined);

        expect(track.jitsiTrack.off).toHaveBeenCalledTimes(1);
    });

    it('removes the listener on unmount so later calls receive no stale events', () => {
        const track = createTrack('remote-v0');

        updateTrack(track);
        component.componentWillUnmount();
        streamingStatusChanged.mockClear();
        track.jitsiTrack.emit(events.TRACK_STREAMING_STATUS_CHANGED, track.jitsiTrack, 'active');

        expect(streamingStatusChanged).not.toHaveBeenCalled();
        expect(track.jitsiTrack.off).toHaveBeenCalledTimes(1);
        component.props = { ...component.props, _videoTrack: undefined };
    });
});
