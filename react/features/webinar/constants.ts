/**
 * The endpoint message a presenter sends a viewer as a fast path when granting or revoking
 * temporary microphone access. The conference metadata stays the source of truth.
 */
export const WEBINAR_ENDPOINT_MESSAGE = 'melp-webinar-allow-audio';

/**
 * The uid of the notification telling a viewer their microphone access changed.
 */
export const WEBINAR_AUDIO_NOTIFICATION_ID = 'WEBINAR_AUDIO_NOTIFICATION_ID';

/**
 * How long a microphone grant learned from an endpoint message may wait for the conference metadata
 * to confirm it before it is dropped as stale.
 */
export const WEBINAR_GRANT_CONFIRM_TIMEOUT_MS = 10000;

/**
 * The placeholder shown for an audience member without a display name.
 */
export const WEBINAR_VISITOR_FALLBACK_NAME_KEY = 'webinar.visitorFallbackName';
