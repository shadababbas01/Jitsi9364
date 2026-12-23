/**
 * Opens the moderator-only "Manage Visitors" (audience) panel.
 *
 * {
 *     type: WEBINAR_PANEL_OPEN
 * }
 */
export const WEBINAR_PANEL_OPEN = 'WEBINAR_PANEL_OPEN';

/**
 * Closes the moderator-only "Manage Visitors" (audience) panel.
 *
 * {
 *     type: WEBINAR_PANEL_CLOSE
 * }
 */
export const WEBINAR_PANEL_CLOSE = 'WEBINAR_PANEL_CLOSE';

/**
 * Replaces the local list of viewer ids granted temporary microphone access.
 *
 * {
 *     type: SET_WEBINAR_ALLOWED_SPEAKERS,
 *     ids: string[]
 * }
 */
export const SET_WEBINAR_ALLOWED_SPEAKERS = 'SET_WEBINAR_ALLOWED_SPEAKERS';

/**
 * Replaces the list of viewers this client promoted to presenter during the session.
 *
 * {
 *     type: SET_WEBINAR_PROMOTED_PRESENTERS,
 *     ids: string[]
 * }
 */
export const SET_WEBINAR_PROMOTED_PRESENTERS = 'SET_WEBINAR_PROMOTED_PRESENTERS';
