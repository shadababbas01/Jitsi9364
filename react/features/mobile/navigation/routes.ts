export const screen = {
    conference: {
        audience: 'Audience',
        breakoutRooms: 'Breakout Rooms',
        carmode: 'Car Mode',
        chat: 'Chat',
        chatTabs: {

            // Must differ from "chat": both screens are registered together, and a navigator refuses two screens
            // with one name, which leaves the call screen blank.
            main: 'Chat Tabs',
            tab: {
                chat: 'Chat',
                polls: 'Polls',
                closedCaptions: 'CC'
            }
        },
        container: 'Conference container',
        gifsMenu: 'GIPHY',
        invite: 'Invite',
        liveStream: 'Live stream',
        audioExtraction: 'Audio Extraction',
        liveCaptions: 'Live Captions',
        main: 'Conference',
        participants: 'Participants',
        root: 'Conference root',
        recording: 'Recording',
        salesforce: 'Link to Salesforce',
        security: 'Security Options',
        sharedDocument: 'Shared document',
        speakerStats: 'Speaker Stats',
        subtitles: 'Subtitles',
        virtualBackground: 'Virtual Background',
        voiceTranslation: 'Voice Translation',
        whiteboard: 'Whiteboard'
    },
    connecting: 'Connecting',
    dialInSummary: 'Dial-In Info',
    preJoin: 'Pre-Join',
    lobby: {
        chat: 'Lobby chat',
        main: 'Lobby',
        root: 'Lobby root'
    },
    settings: {
        language: 'Language',
        links: {
            help: 'Help',
            privacy: 'Privacy',
            terms: 'Terms'
        },
        main: 'Settings',
        profile: 'Profile'
    },
    unsafeRoomWarning: 'Unsafe Room Warning',
    visitorsQueue: 'Visitors Queue',
    welcome: {
        main: 'Welcome',
        tabs: {
            calendar: 'Calendar',
            recent: 'Recent'
        }
    }
};
