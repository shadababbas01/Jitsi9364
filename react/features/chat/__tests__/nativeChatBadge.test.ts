import { NativeModules } from 'react-native';

import { getNativeChatUnreadStatus } from '../unreadMessages';

const { readFileSync } = require('fs');
const React = require('react');
const ts = require('typescript');
const { runInNewContext } = require('vm');

jest.mock('react-native', () => ({
    NativeModules: { NativeCallsNew: { OpenChat: jest.fn() } }
}));
jest.mock('react-redux', () => ({
    connect: (mapStateToProps: Function) => (component: Function) => Object.assign(component, { mapStateToProps })
}));
jest.mock('../../base/flags/functions', () => ({ getFeatureFlag: () => true }));
jest.mock('../../base/i18n/functions', () => ({ translate: (component: Function) => component }));
jest.mock('../../base/icons/svg', () => ({ IconMessage: 'message', IconMessageDot: 'message-dot' }));
jest.mock('../../base/toolbox/components/AbstractButton', () => ({
    __esModule: true,
    default: class {
        props: any;

        constructor(props: any) {
            this.props = props;
        }
    }
}));
jest.mock('../functions', () => ({ isChatDisabled: () => false }));

const ChatButton = require('../components/native/ChatButton').default;

/**
 * Loads real conference components with native rendering and hooks stubbed for Node.
 *
 * @param {string} relativePath - Component path relative to this test.
 * @param {boolean} conference - Whether to expose the conference class before its navigation wrapper.
 * @returns {Object} The component used by the application.
 */
function loadComponent(relativePath: string, conference = false) {
    let source = readFileSync((require as any).resolve(relativePath), 'utf8');

    if (conference) {
        const ast = ts.createSourceFile(relativePath, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
        const exported = ast.statements.find(ts.isExportAssignment);

        source = `${source.slice(0, exported.getStart(ast))}export default Conference;`;
    }

    const { outputText } = ts.transpileModule(source, {
        compilerOptions: {
            esModuleInterop: true,
            jsx: ts.JsxEmit.React,
            module: ts.ModuleKind.CommonJS,
            target: ts.ScriptTarget.ES2020
        }
    });
    const componentModule = { exports: {} as any };
    const requireDependency = (name: string) => name === 'react' ? {
        ...React,
        useEffect: () => undefined,
        useMemo: (factory: Function) => factory(),
        useRef: (current: any) => ({ current })
    } : {
        __esModule: true,
        default: name,
        AbstractConference: class extends React.Component {
            renderNotificationsContainer() {
                return null;
            }
        },
        Animated: {
            Value: class {
                interpolate() {
                    return 0;
                }
            },
            View: 'AnimatedView'
        },
        ASPECT_RATIO_WIDE: 'wide',
        connect: () => (component: any) => component,
        getNativeChatUnreadStatus,
        getParticipantCountForDisplay: () => 2,
        heightPercentageToDP: () => 300,
        NativeModules: {},
        Platform: { OS: 'android' },
        SafeAreaView: 'SafeAreaView',
        useSelector: (selector: Function) => selector({
            'features/base/participants': { raisedHandsQueue: [] },
            'features/base/responsive-ui': { aspectRatio: 'portrait' }
        }),
        View: 'View'
    };

    runInNewContext(outputText, {
        clearInterval,
        clearTimeout,
        exports: componentModule.exports,
        module: componentModule,
        require: requireDependency,
        setInterval,
        setTimeout
    });

    return componentModule.exports.default;
}

/**
 * Finds a native component in the React tree without mounting its UI dependencies.
 *
 * @param {Object} node - The rendered React tree.
 * @param {string} suffix - The component module name to find.
 * @returns {Object | undefined} The matching element.
 */
function findElement(node: any, suffix: string): any {
    if (!React.isValidElement(node)) {
        return undefined;
    }
    if (typeof node.type === 'string' && node.type.endsWith(suffix)) {
        return node;
    }
    for (const child of React.Children.toArray(node.props.children)) {
        const found = findElement(child, suffix);

        if (found) {
            return found;
        }
    }

    return undefined;
}

const Conference = loadComponent('../../conference/components/native/Conference.tsx', true);
const SideToolbar = loadComponent('../../conference/components/native/SideToolbar.tsx');

describe.each([ false, true ])('23feb2026 message dot, audio only: %s', audioOnly => {
    let conference: any;

    beforeEach(() => {
        jest.clearAllMocks();
        conference = new Conference({
            _aspectRatio: 'portrait',
            _audioOnlyEnabled: audioOnly,
            _shouldDisplayTileView: true,
            _toolboxVisible: true,
            dispatch: jest.fn(),
            insets: { top: 0 },
            isTeamsCall: true
        });
        conference.setState = (state: any) => {
            conference.state = { ...conference.state, ...state };
        };
    });

    const chatProps = () => {
        const tree = conference._renderContent();

        if (audioOnly) {
            return findElement(tree, '/CustomisedToolBox').props;
        }
        const sideToolbar = findElement(tree, '/SideToolbar');
        const sideTree = SideToolbar({ ...sideToolbar.props, _audioDeviceButtonEnabled: true, _visible: true });

        return findElement(sideTree, '/ChatButton').props;
    };

    it('starts without a dot and forwards true and false native flags to the icon', () => {
        expect(chatProps().ismessage).toBe(false);

        for (const newMessage of [ true, false, true ]) {
            conference._setInCallMessage({ newMessage });

            const button = new ChatButton(chatProps());

            expect(button._isToggled()).toBe(newMessage);
        }
    });

    it('clears the shared dot when opening native chat', () => {
        conference._setInCallMessage({ newMessage: true });
        const button = new ChatButton(chatProps());

        button._handleClick();

        expect(NativeModules.NativeCallsNew.OpenChat).toHaveBeenCalledTimes(1);
        expect(chatProps().ismessage).toBe(false);
        expect(conference.props.dispatch).not.toHaveBeenCalled();
    });

    it('does not infer a native unread message from arbitrary message text', () => {
        conference._setInCallMessage({ message: 'Unrelated payload' });

        expect(chatProps().ismessage).toBe(false);
    });

    it('clears the flag when a native event no longer reports a new message', () => {
        conference._setInCallMessage({ newMessage: true });
        conference._setInCallMessage({});

        expect(chatProps().ismessage).toBe(false);
    });
});

it('does not let Jitsi counters or old settings override the conference message flag', () => {
    const mapped = ChatButton.mapStateToProps({
        'features/base/settings': { hasInCallMessage: true },
        'features/chat': { unreadMessagesCount: 99, unreadFilesCount: 3 },
        'features/polls': { unreadPollsCount: 3 }
    }, {});
    const button = new ChatButton({ ...mapped, ismessage: false });

    expect(button._isToggled()).toBe(false);
});
