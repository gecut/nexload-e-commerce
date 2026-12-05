/** Window event fired when the session ended: an API call answered 401, or the visitor signed out in this tab. */
export const signedOutEvent = "nexload:signed-out";

/** Tells session-bound client state (header account, cart) that the session ended, so it drops member data. */
export function announceSignedOut(target: EventTarget = window): void {
  target.dispatchEvent(new Event(signedOutEvent));
}
