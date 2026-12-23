import i18n from 'i18next';
import { batch } from 'react-redux';

import { IStore } from '../app/types';
import { IStateful } from '../base/app/types';
import {
    CONFERENCE_JOINED,
    CONFERENCE_WILL_LEAVE,
    ENDPOINT_MESSAGE_RECEIVED,
    UPDATE_CONFERENCE_METADATA
} from '../base/conference/actionTypes';
import { IConferenceMetadata } from '../base/conference/reducer';
import { SET_CONFIG, UPDATE_CONFIG } from '../base/config/actionTypes';
import { CONNECTION_FAILED } from '../base/connection/actionTypes';
import { connect, setPreferVisitor } from '../base/connection/actions';
import { disconnect } from '../base/connection/actions.any';
import { hideDialog, openDialog } from '../base/dialog/actions';
import { JitsiConferenceEvents, JitsiConnectionErrors } from '../base/lib-jitsi-meet';
import { MEDIA_TYPE } from '../base/media/constants';
import { PARTICIPANT_JOINED, PARTICIPANT_LEFT, PARTICIPANT_UPDATED } from '../base/participants/actionTypes';
import { pinParticipant, raiseHand } from '../base/participants/actions';
import {
    getLocalParticipant,
    getNormalizedDisplayName,
    getParticipantById,
    isLocalParticipantModerator
} from '../base/participants/functions';
import MiddlewareRegistry from '../base/redux/MiddlewareRegistry';
import { toState } from '../base/redux/functions';
import { updateSettings } from '../base/settings/actions';
import { replaceLocalTrack } from '../base/tracks/actions.any';
import { getLocalTracks } from '../base/tracks/functions.any';
import { BUTTON_TYPES } from '../base/ui/constants.any';
import { selectParticipantInLargeVideo } from '../large-video/actions.any';
import { hideNotification, showNotification } from '../notifications/actions';
import {
    NOTIFICATION_ICON,
    NOTIFICATION_TIMEOUT_TYPE,
    VISITORS_NOT_LIVE_NOTIFICATION_ID,
    VISITORS_PROMOTION_NOTIFICATION_ID
} from '../notifications/constants';
import { INotificationProps } from '../notifications/types';
import { open as openParticipantsPane } from '../participants-pane/actions';
import { joinConference } from '../prejoin/actions';
import { setTileView } from '../video-layout/actions.any';
import {
    isJwtWorkshopPresenter,
    isWorkshopMediaRestricted,
    isWorkshopWebinarEnabled
} from '../webinar/functions';

import { VisitorsListWebsocketClient } from './VisitorsListWebsocketClient';
import { SUBSCRIBE_VISITORS_LIST, UPDATE_VISITORS_IN_QUEUE_COUNT } from './actionTypes';
import {
    approveRequest,
    clearPromotionRequest,
    denyRequest,
    goLive,
    promotionRequestReceived,
    setIAmVisitor,
    setInVisitorsQueue,
    setIsDemotingToViewer,
    setVisitorDemoteActor,
    setVisitorsSupported,
    updateVisitorsInQueueCount,
    updateVisitorsList
} from './actions';
import { JoinMeetingDialog } from './components';
import { getPromotionRequests, getVisitorsInQueueCount, isVisitorsListEnabled } from './functions';
import logger from './logger';
import { WebsocketClient } from './websocket-client';

/**
 * The uid of the notification telling a viewer they were promoted to presenter.
 */
const WEBINAR_PRESENTER_NOTIFICATION_ID = 'WEBINAR_PRESENTER_NOTIFICATION_ID';

/**
 * How long the move back to viewer waits for the disconnect before reconnecting anyway: lib-jitsi-meet may have
 * dropped the connection already, in which case the disconnect never settles.
 */
const DEMOTE_DISCONNECT_TIMEOUT_MS = 3000;

/**
 * Set at CONFERENCE_WILL_LEAVE when a webinar presenter moves between breakout rooms, so the next
 * CONFERENCE_JOINED does not take them through the viewer join path while their role is restored.
 */
let promotedPresenterRoomSwitchPending = false;

/**
 * True from CONFERENCE_WILL_LEAVE until the next CONFERENCE_JOINED. PARTICIPANT_UPDATED keeps firing during the
 * teardown and must not flip the role or reopen the join dialog that was just hidden.
 */
let _leavingConference = false;
let _conferenceJoined = false;

/**
 * The waiting count last shown in the "not live" notification, so that it is re-shown only when it changes:
 * PARTICIPANT_UPDATED fires many times a second in a large audience.
 */
let _lastNotLiveCount: number | undefined;

/**
 * Whether the webinar join dialog may be opened now.
 *
 * @param {IStateful} stateful - The redux store or {@code getState} function.
 * @returns {boolean}
 */
function _shouldOpenJoinMeetingDialog(stateful: IStateful) {
    return Boolean(
        _conferenceJoined
        && !_leavingConference
        && !toState(stateful)['features/breakout-rooms']?.roomSwitching
    );
}

/**
 * Keeps a real display name across the reconnect of a move back to viewer, during which the local participant
 * can briefly fall back to a placeholder name that would then leak into chat.
 *
 * @param {Dispatch} dispatch - The Redux dispatch function.
 * @param {Function} getState - The Redux getState function.
 * @returns {void}
 */
function _preserveLocalDisplayName(dispatch: IStore['dispatch'], getState: IStore['getState']) {
    const state = getState();
    const displayName = getNormalizedDisplayName(getLocalParticipant(state)?.name ?? '');

    if (!displayName) {
        return;
    }

    const { defaultLocalDisplayName, defaultRemoteDisplayName } = state['features/base/config'];
    const placeholders = [ defaultLocalDisplayName, defaultRemoteDisplayName, 'attendee' ]
        .filter((name): name is string => typeof name === 'string')
        .map(name => name.trim().toLowerCase());

    if (!placeholders.includes(displayName.toLowerCase())) {
        dispatch(updateSettings({ displayName }));
    }
}

/**
 * Puts a webinar viewer into a layout that does not leave them pinned to an empty stage.
 *
 * @param {Dispatch} dispatch - The Redux dispatch function.
 * @returns {void}
 */
function _applyWorkshopViewerLayout(dispatch: IStore['dispatch']) {
    dispatch(pinParticipant(null));
    dispatch(setTileView(true));
    dispatch(selectParticipantInLargeVideo());
}

/**
 * Disposes local tracks of the given media types.
 *
 * @param {Dispatch} dispatch - The Redux dispatch function.
 * @param {Function} getState - The Redux getState function.
 * @param {Function} predicate - Selects the tracks to dispose.
 * @returns {number} How many tracks were disposed.
 */
function _disposeLocalTracks(
        dispatch: IStore['dispatch'],
        getState: IStore['getState'],
        predicate: (mediaType: string) => boolean) {
    const tracks = getLocalTracks(getState()['features/base/tracks'])
        .filter(track => track.jitsiTrack && predicate(track.mediaType));

    for (const track of tracks) {
        dispatch(replaceLocalTrack(track.jitsiTrack, null))
            .catch((error: unknown) => logger.warn('webinar: failed to dispose a local track', error));
    }

    return tracks.length;
}

/**
 * Webinar role decision. A local participant who is neither a JWT presenter nor a MUC moderator becomes a
 * viewer and loses their local tracks; a viewer who becomes a moderator (promotion) becomes a presenter again.
 * The JWT claim is used besides the MUC role because Jicofo grants the role only after CONFERENCE_JOINED, and a
 * presenter must not pass through the viewer state meanwhile.
 *
 * @param {Dispatch} dispatch - The Redux dispatch function.
 * @param {Function} getState - The Redux getState function.
 * @returns {('visitor'|'presenter'|undefined)} The transition made, if any.
 */
function _maybeFlipWebinarVisitor(dispatch: IStore['dispatch'], getState: IStore['getState']) {
    const state = getState();

    if (!isWorkshopWebinarEnabled(state)) {
        return;
    }

    const isModerator = isJwtWorkshopPresenter(state) || isLocalParticipantModerator(state);
    const currentlyVisitor = state['features/visitors'].iAmVisitor;
    const roomSwitching = state['features/breakout-rooms']?.roomSwitching;

    // A breakout room move can drop a promoted presenter's role for a moment: not a demotion.
    if (roomSwitching && !isModerator && !currentlyVisitor) {
        return;
    }

    if (!isModerator && !currentlyVisitor) {
        dispatch(setIAmVisitor(true));
        _applyWorkshopViewerLayout(dispatch);

        const disposed = _disposeLocalTracks(dispatch, getState, () => true);

        logger.info(`webinar: flipped to visitor (disposed ${disposed} local track(s))`);

        return 'visitor';
    }

    if (isModerator && currentlyVisitor) {
        // Tracks are not recreated: the promoted presenter turns the camera or microphone on themselves.
        dispatch(setIAmVisitor(false));
        logger.info('webinar: flipped to presenter (role promoted)');

        return 'presenter';
    }
}

/**
 * Whether the local webinar viewer should see the waiting screen.
 *
 * @param {IStateful} stateful - The redux store or {@code getState} function.
 * @returns {boolean}
 */
function _isLocalWebinarWaiting(stateful: IStateful) {
    const state = toState(stateful);

    return Boolean(
        isWorkshopWebinarEnabled(state)
        && state['features/visitors'].iAmVisitor
        && state['features/base/conference'].metadata?.visitors?.live === false
    );
}

/**
 * Subscribes to the visitors-supported flag of the conference.
 *
 * @param {Dispatch} dispatch - The Redux dispatch function.
 * @param {Object} conference - The joined conference.
 * @returns {void}
 */
function _trackVisitorsSupported(dispatch: IStore['dispatch'], conference: any) {
    dispatch(setVisitorsSupported(conference.isVisitorsSupported()));
    conference.on(JitsiConferenceEvents.VISITORS_SUPPORTED_CHANGED, (value: boolean) => {
        dispatch(setVisitorsSupported(value));
    });
}

/**
 * Shows the demotion notice to a participant who was just moved back to viewer.
 *
 * @param {Dispatch} dispatch - The Redux dispatch function.
 * @param {string} demoteActorDisplayName - Who moved them.
 * @returns {void}
 */
function _showDemotedNotification(dispatch: IStore['dispatch'], demoteActorDisplayName: string) {
    const notificationParams: INotificationProps = {
        titleKey: 'visitors.notification.title',
        descriptionKey: 'visitors.notification.demoteDescription',
        descriptionArguments: {
            actor: demoteActorDisplayName
        }
    };

    batch(() => {
        dispatch(showNotification(notificationParams, NOTIFICATION_TIMEOUT_TYPE.STICKY));
        dispatch(setVisitorDemoteActor(undefined));
    });
}

/**
 * Handles CONFERENCE_JOINED in a webinar session.
 *
 * @param {Dispatch} dispatch - The Redux dispatch function.
 * @param {Function} getState - The Redux getState function.
 * @param {Object} conference - The joined conference.
 * @returns {void}
 */
function _onWebinarConferenceJoined(dispatch: IStore['dispatch'], getState: IStore['getState'], conference: any) {
    _trackVisitorsSupported(dispatch, conference);

    if (promotedPresenterRoomSwitchPending || isJwtWorkshopPresenter(getState)) {
        // A presenter's MUC role is not known yet: PARTICIPANT_UPDATED decides once Jicofo grants it.
        promotedPresenterRoomSwitchPending = false;
        dispatch(setInVisitorsQueue(false));

        return;
    }

    // The JWT is authoritative for viewers, so they are flipped right away. This also keeps a PARTICIPANT_UPDATED
    // that arrives before CONFERENCE_JOINED from opening the dialog early.
    _maybeFlipWebinarVisitor(dispatch, getState);
    _applyWorkshopViewerLayout(dispatch);

    const { demoteActorDisplayName } = getState()['features/visitors'];

    if (_isLocalWebinarWaiting(getState)) {
        dispatch(setInVisitorsQueue(true));
    } else {
        dispatch(setInVisitorsQueue(false));
        if (demoteActorDisplayName) {
            _showDemotedNotification(dispatch, demoteActorDisplayName);
        } else {
            dispatch(openDialog('JoinMeetingDialog', JoinMeetingDialog));
        }
    }
}

/**
 * Handles the local participant's PARTICIPANT_UPDATED in a webinar session: re-decides the role and updates the
 * waiting screen, the join dialog and the promotion notice.
 *
 * @param {Dispatch} dispatch - The Redux dispatch function.
 * @param {Function} getState - The Redux getState function.
 * @returns {void}
 */
function _onWebinarLocalParticipantUpdated(dispatch: IStore['dispatch'], getState: IStore['getState']) {
    const transition = _maybeFlipWebinarVisitor(dispatch, getState);
    const shouldQueue = _isLocalWebinarWaiting(getState);

    if (getState()['features/visitors'].inQueue !== shouldQueue) {
        dispatch(setInVisitorsQueue(shouldQueue));
    }

    if (transition === 'visitor' && !shouldQueue && _shouldOpenJoinMeetingDialog(getState)) {
        dispatch(openDialog('JoinMeetingDialog', JoinMeetingDialog));
    } else if (transition === 'presenter') {
        promotedPresenterRoomSwitchPending = false;
        dispatch(hideDialog('JoinMeetingDialog', JoinMeetingDialog));
        dispatch(showNotification({
            descriptionKey: 'webinar.notify.promotedDescription',
            icon: NOTIFICATION_ICON.PARTICIPANT,
            titleKey: 'webinar.notify.promotedTitle',
            uid: WEBINAR_PRESENTER_NOTIFICATION_ID
        }, NOTIFICATION_TIMEOUT_TYPE.SHORT));
    }
}

/**
 * Shows, refreshes or hides the presenter's "not live yet" notice in a webinar session. The notice is re-shown
 * only when the waiting count changes.
 *
 * @param {Dispatch} dispatch - The Redux dispatch function.
 * @param {Function} getState - The Redux getState function.
 * @returns {void}
 */
function _refreshWebinarNotLiveNotification(dispatch: IStore['dispatch'], getState: IStore['getState']) {
    const state = getState();

    if (!isWorkshopWebinarEnabled(state) || !isLocalParticipantModerator(state)) {
        return;
    }

    if (state['features/base/conference'].metadata?.visitors?.live === false) {
        const count = getVisitorsInQueueCount(state);

        if (count !== _lastNotLiveCount) {
            _lastNotLiveCount = count;
            _showNotLiveNotification(dispatch, count);
        }
    } else if (typeof _lastNotLiveCount !== 'undefined') {
        _lastNotLiveCount = undefined;
        dispatch(hideNotification(VISITORS_NOT_LIVE_NOTIFICATION_ID));
    }
}

/**
 * Handles a viewer's UPDATE_CONFERENCE_METADATA in a webinar session: the waiting screen follows the live flag,
 * and the join dialog opens when the session goes live.
 *
 * @param {Dispatch} dispatch - The Redux dispatch function.
 * @param {Function} getState - The Redux getState function.
 * @returns {void}
 */
function _onWebinarMetadataUpdated(dispatch: IStore['dispatch'], getState: IStore['getState']) {
    const state = getState();

    if (state['features/visitors'].iAmVisitor) {
        const { inQueue } = state['features/visitors'];
        const shouldQueue = _isLocalWebinarWaiting(state);

        if (inQueue !== shouldQueue) {
            dispatch(setInVisitorsQueue(shouldQueue));
        }

        if (inQueue && !shouldQueue && _shouldOpenJoinMeetingDialog(state)) {
            dispatch(openDialog('JoinMeetingDialog', JoinMeetingDialog));
        }
    }

    _refreshWebinarNotLiveNotification(dispatch, getState);
}

MiddlewareRegistry.register(({ dispatch, getState }) => next => action => {
    switch (action.type) {
    case CONFERENCE_JOINED: {
        const { conference } = action;

        _conferenceJoined = true;
        _leavingConference = false;
        _lastNotLiveCount = undefined;
        dispatch(setIsDemotingToViewer(false));

        if (isWorkshopWebinarEnabled(getState)) {
            _onWebinarConferenceJoined(dispatch, getState, conference);
        } else {
            // A webinar of an earlier session must not leave this one in a waiting state.
            promotedPresenterRoomSwitchPending = false;

            if (getState()['features/visitors'].iAmVisitor) {
                const { demoteActorDisplayName } = getState()['features/visitors'];
                const { showJoinMeetingDialog = true } = getState()['features/base/config'].visitors || {};

                if (demoteActorDisplayName) {
                    _showDemotedNotification(dispatch, demoteActorDisplayName);
                } else if (showJoinMeetingDialog) {
                    dispatch(openDialog('JoinMeetingDialog', JoinMeetingDialog));
                }
            } else {
                _trackVisitorsSupported(dispatch, conference);
            }
        }

        conference.on(JitsiConferenceEvents.VISITORS_MESSAGE, (
                msg: { action: string; actor: string; from: string; id: string; nick: string; on: boolean; }) => {

            if (msg.action === 'demote-request') {
                // we need it before the disconnect
                const participantById = getParticipantById(getState, msg.actor);
                const localParticipant = getLocalParticipant(getState);

                if (localParticipant && localParticipant.id === msg.id) {
                    _preserveLocalDisplayName(dispatch, getState);

                    // Tells the KICKED handler that leaving the room now is not a kick.
                    dispatch(setIsDemotingToViewer(true));

                    const reconnectAsVisitor = () => {
                        dispatch(setPreferVisitor(true));

                        // we need to set the name, so we can use it later in the notification
                        if (participantById) {
                            dispatch(setVisitorDemoteActor(participantById.name));
                        }

                        logger.info('Dispatching connect on demote request visitor message for local participant.');

                        return dispatch(connect());
                    };

                    Promise.race([
                        dispatch(disconnect(true)),
                        new Promise<void>(resolve => setTimeout(resolve, DEMOTE_DISCONNECT_TIMEOUT_MS))
                    ]).then(reconnectAsVisitor);
                }
            } else if (msg.action === 'promotion-request') {
                const request = {
                    from: msg.from,
                    nick: msg.nick
                };

                if (msg.on) {
                    dispatch(promotionRequestReceived(request));
                } else {
                    dispatch(clearPromotionRequest(request));
                }
                _handlePromotionNotification({
                    dispatch,
                    getState
                });
            } else {
                logger.error('Unknown action:', msg.action);
            }
        });

        conference.on(JitsiConferenceEvents.VISITORS_REJECTION, () => {
            dispatch(raiseHand(false));
        });

        break;
    }
    case CONFERENCE_WILL_LEAVE: {
        WebsocketClient.getInstance().disconnect();
        VisitorsListWebsocketClient.getInstance().disconnect();

        _conferenceJoined = false;
        _leavingConference = true;
        _lastNotLiveCount = undefined;
        promotedPresenterRoomSwitchPending = Boolean(
            isWorkshopWebinarEnabled(getState)
            && getState()['features/breakout-rooms']?.roomSwitching
            && !getState()['features/visitors'].iAmVisitor
        );
        dispatch(hideDialog('JoinMeetingDialog', JoinMeetingDialog));
        break;
    }
    case SUBSCRIBE_VISITORS_LIST: {
        if (isVisitorsListEnabled(getState()) && !VisitorsListWebsocketClient.getInstance().isActive()) {
            _subscribeVisitorsList(getState, dispatch);
        }
        break;
    }
    case ENDPOINT_MESSAGE_RECEIVED: {
        const { data } = action;

        if (data?.action === 'promotion-response' && data.approved) {
            const request = getPromotionRequests(getState())
                .find((r: any) => r.from === data.id);

            request && dispatch(clearPromotionRequest(request));
        }
        break;
    }
    case CONNECTION_FAILED: {
        const { error } = action;

        if (error?.name !== JitsiConnectionErrors.NOT_LIVE_ERROR) {
            break;
        }

        const { hosts, visitors: visitorsConfig } = getState()['features/base/config'];
        const { locationURL } = getState()['features/base/connection'];

        if (!visitorsConfig?.queueService || !locationURL) {
            break;
        }

        // let's subscribe for visitor waiting queue
        const { room } = getState()['features/base/conference'];
        const { disableBeforeUnloadHandlers = false } = getState()['features/base/config'];
        const conferenceJid = `${room}@${hosts?.muc}`;
        const beforeUnloadHandler = () => {
            WebsocketClient.getInstance().disconnect();
        };

        WebsocketClient.getInstance()
            .connect(`wss://${visitorsConfig?.queueService}/visitor/websocket`,
                `/secured/conference/visitor/topic.${conferenceJid}`,
                msg => {
                    if ('status' in msg && msg.status === 'live') {
                        logger.info('The conference is now live!');


                        WebsocketClient.getInstance().disconnect()
                            .then(() => {
                                window.removeEventListener(
                                    disableBeforeUnloadHandlers ? 'unload' : 'beforeunload',
                                    beforeUnloadHandler);
                                let delay = 0;

                                // now let's connect to meeting
                                if ('randomDelayMs' in msg) {
                                    delay = msg.randomDelayMs;
                                }

                                if (WebsocketClient.getInstance().connectCount > 3) {
                                    // if we keep connecting/disconnecting, let's slow it down
                                    delay = 30 * 1000;
                                }

                                setTimeout(() => {
                                    logger.info('Dispatching joinConference on conference live event.');
                                    dispatch(joinConference());
                                    dispatch(setInVisitorsQueue(false));
                                }, Math.random() * delay);
                            });
                    }
                },

                getState()['features/base/jwt'].jwt,
                () => {
                    dispatch(setInVisitorsQueue(true));
                });

        /**
         * Disconnecting the WebSocket client when the user closes the page.
         */
        window.addEventListener(disableBeforeUnloadHandlers ? 'unload' : 'beforeunload', beforeUnloadHandler);


        break;
    }
    case PARTICIPANT_JOINED:
    case PARTICIPANT_LEFT: {
        const result = next(action);

        // A webinar's waiting count is counted on the client, so it changes with every join and leave.
        _refreshWebinarNotLiveNotification(dispatch, getState);

        return result;
    }
    case PARTICIPANT_UPDATED: {
        const result = next(action);

        if (!isWorkshopWebinarEnabled(getState)) {
            const { metadata } = getState()['features/base/conference'];

            _handleQueueAndNotification(dispatch, getState, metadata);

            return result;
        }

        _refreshWebinarNotLiveNotification(dispatch, getState);

        const localId = getLocalParticipant(getState)?.id;

        if (!_leavingConference && localId && action.participant?.id === localId) {
            _onWebinarLocalParticipantUpdated(dispatch, getState);
        }

        return result;
    }
    case SET_CONFIG:
    case UPDATE_CONFIG: {
        const result = next(action);
        const { preferVisitor } = action.config;

        if (action.type === SET_CONFIG && preferVisitor !== undefined) {
            setPreferVisitor(preferVisitor);
        }

        if (isWorkshopWebinarEnabled(getState)) {
            // Webinar viewers are already in the room: there is no server-side queue to wait in.
            getState()['features/visitors'].inQueue && dispatch(setInVisitorsQueue(false));

            // Release the camera of a known viewer as soon as the token says so, instead of leaving its light on
            // until CONFERENCE_JOINED.
            if (isWorkshopMediaRestricted(getState)) {
                _disposeLocalTracks(dispatch, getState, mediaType => mediaType !== MEDIA_TYPE.AUDIO);
            }
        }

        return result;
    }
    case UPDATE_CONFERENCE_METADATA: {
        const result = next(action);

        if (isWorkshopWebinarEnabled(getState)) {
            _onWebinarMetadataUpdated(dispatch, getState);
        } else {
            _handleQueueAndNotification(dispatch, getState, action.metadata);
        }

        return result;
    }
    case UPDATE_VISITORS_IN_QUEUE_COUNT: {
        _showNotLiveNotification(dispatch, action.count);

        break;
    }
    }

    return next(action);
});

/**
 * Handles the queue connection and notification for visitors if needed.
 *
 * @param {IStore.dispatch} dispatch - The Redux dispatch function.
 * @param {IStore.getState} getState - The Redux getState function.
 * @param {IConferenceMetadata} metadata - The conference metadata.
 * @returns {void}
 */
function _handleQueueAndNotification(
        dispatch: IStore['dispatch'],
        getState: IStore['getState'],
        metadata: IConferenceMetadata | undefined): void {
    const { visitors: visitorsConfig } = toState(getState)['features/base/config'];

    if (!(visitorsConfig?.queueService && isLocalParticipantModerator(getState))) {
        return;
    }

    if (metadata?.visitors?.live === false) {
        if (!WebsocketClient.getInstance().isActive()) {
            // if metadata go live changes to goLive false and local is moderator
            // we should subscribe to the service if available to listen for waiting visitors
            _subscribeQueueStats(getState(), dispatch);
        }

        _showNotLiveNotification(dispatch, getVisitorsInQueueCount(getState));
    } else if (metadata?.visitors?.live) {
        dispatch(hideNotification(VISITORS_NOT_LIVE_NOTIFICATION_ID));
        WebsocketClient.getInstance().disconnect();
    }
}

/**
 * Shows a notification that the meeting is not live.
 *
 * @param {Dispatch} dispatch - The Redux dispatch function.
 * @param {number} count - The count of visitors waiting.
 * @returns {void}
 */
function _showNotLiveNotification(dispatch: IStore['dispatch'], count: number): void {
    // let's show notification
    dispatch(showNotification({
        titleKey: 'notify.waitingVisitorsTitle',
        descriptionKey: 'notify.waitingVisitors',
        descriptionArguments: {
            waitingVisitors: count
        },
        disableClosing: true,
        uid: VISITORS_NOT_LIVE_NOTIFICATION_ID,
        customActionNameKey: [ 'participantsPane.actions.goLive' ],
        customActionType: [ BUTTON_TYPES.PRIMARY ],
        customActionHandler: [ () => batch(() => {
            dispatch(hideNotification(VISITORS_NOT_LIVE_NOTIFICATION_ID));
            dispatch(goLive());
        }) ],
        icon: NOTIFICATION_ICON.PARTICIPANTS
    }, NOTIFICATION_TIMEOUT_TYPE.STICKY));
}

/**
 * Subscribe for moderator stats.
 *
 * @param {Function|Object} stateful - The redux store or {@code getState}
 * function.
 * @param {Dispatch} dispatch - The Redux dispatch function.
 * @returns {void}
 */
function _subscribeQueueStats(stateful: IStateful, dispatch: IStore['dispatch']) {
    const { hosts } = toState(stateful)['features/base/config'];
    const { room } = toState(stateful)['features/base/conference'];
    const conferenceJid = `${room}@${hosts?.muc}`;

    const { visitors: visitorsConfig } = toState(stateful)['features/base/config'];

    WebsocketClient.getInstance()
        .connect(`wss://${visitorsConfig?.queueService}/visitor/websocket`,
            `/secured/conference/state/topic.${conferenceJid}`,
            msg => {
                if ('visitorsWaiting' in msg) {
                    dispatch(updateVisitorsInQueueCount(msg.visitorsWaiting));
                }
            },
            toState(stateful)['features/base/jwt'].jwt);
}

/**
 * Subscribes to the visitors list via WebSocket for real-time updates. This function establishes a WebSocket
 * connection to track visitors in a conference.
 *
 * @param {IStore.getState} getState - Function to retrieve the current Redux state.
 * @param {IStore.dispatch} dispatch - Function to dispatch Redux actions.
 * @returns {void}
 */
function _subscribeVisitorsList(getState: IStore['getState'], dispatch: IStore['dispatch']) {
    const state = getState();
    const { visitors: visitorsConfig } = state['features/base/config'];
    const conference = state['features/base/conference'].conference;
    const meetingId = conference?.getMeetingUniqueId();
    const localParticipant = getLocalParticipant(state);
    const participantId = localParticipant?.id;

    if (!visitorsConfig?.queueService || !meetingId || !participantId) {
        logger.warn(`Missing required data for visitors list subscription', ${JSON.stringify({
            queueService: visitorsConfig?.queueService,
            meetingId,
            participantId: participantId ? 'participantId present' : 'participantId missing'
        })}`);

        return;
    }

    const queueEndpoint = `/secured/conference/visitors-list/queue/${meetingId}/${participantId}`;
    const topicEndpoint = `/secured/conference/visitors-list/topic/${meetingId}`;

    logger.debug('Starting visitors list subscription');

    VisitorsListWebsocketClient.getInstance()
        .connectVisitorsList(
            `wss://${visitorsConfig.queueService}/visitors-list/websocket`,
            queueEndpoint,
            topicEndpoint,
            // Initial list callback - replace entire list
            initialVisitors => {
                const visitors = initialVisitors.map(v => ({ id: v.r, name: v.n }));

                dispatch(updateVisitorsList(visitors));
            },
            // Delta updates callback - apply incremental changes
            updates => {
                let visitors = [ ...(getState()['features/visitors'].visitors ?? []) ];

                updates.forEach(u => {
                    if (u.s === 'j') {
                        const index = visitors.findIndex(v => v.id === u.r);

                        if (index === -1) {
                            visitors.push({ id: u.r, name: u.n });
                        } else {
                            visitors[index] = { id: u.r, name: u.n };
                        }
                    } else if (u.s === 'l') {
                        visitors = visitors.filter(v => v.id !== u.r);
                    }
                });

                dispatch(updateVisitorsList(visitors));
            },
            getState()['features/base/jwt'].jwt);
}

/**
 * Function to handle the promotion notification.
 *
 * @param {Object} store - The Redux store.
 * @returns {void}
 */
function _handlePromotionNotification(
        { dispatch, getState }: { dispatch: IStore['dispatch']; getState: IStore['getState']; }) {
    const requests = getPromotionRequests(getState());

    if (requests.length === 0) {
        dispatch(hideNotification(VISITORS_PROMOTION_NOTIFICATION_ID));

        return;
    }

    let notificationTitle;
    let customActionNameKey;
    let customActionHandler;
    let customActionType;
    let descriptionKey;
    let icon;

    if (requests.length === 1) {
        const firstRequest = requests[0];

        descriptionKey = 'notify.participantWantsToJoin';
        notificationTitle = firstRequest.nick;
        icon = NOTIFICATION_ICON.PARTICIPANT;
        customActionNameKey = [ 'participantsPane.actions.admit', 'participantsPane.actions.reject' ];
        customActionType = [ BUTTON_TYPES.PRIMARY, BUTTON_TYPES.DESTRUCTIVE ];
        customActionHandler = [ () => batch(() => {
            dispatch(hideNotification(VISITORS_PROMOTION_NOTIFICATION_ID));
            dispatch(approveRequest(firstRequest));
        }),
        () => batch(() => {
            dispatch(hideNotification(VISITORS_PROMOTION_NOTIFICATION_ID));
            dispatch(denyRequest(firstRequest));
        }) ];
    } else {
        descriptionKey = 'notify.participantsWantToJoin';
        notificationTitle = i18n.t('notify.waitingParticipants', {
            waitingParticipants: requests.length
        });
        icon = NOTIFICATION_ICON.PARTICIPANTS;
        customActionNameKey = [ 'notify.viewVisitors' ];
        customActionType = [ BUTTON_TYPES.PRIMARY ];
        customActionHandler = [ () => batch(() => {
            dispatch(hideNotification(VISITORS_PROMOTION_NOTIFICATION_ID));
            dispatch(openParticipantsPane());
        }) ];
    }

    dispatch(showNotification({
        title: notificationTitle,
        descriptionKey,
        uid: VISITORS_PROMOTION_NOTIFICATION_ID,
        customActionNameKey,
        customActionType,
        customActionHandler,
        icon
    }, NOTIFICATION_TIMEOUT_TYPE.STICKY));
}
