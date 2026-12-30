import { tellOtherTabs } from "./tabs.service";

/** Window event fired when the session ended: an API call answered 401, or the visitor signed out in this or another tab. */
export const signedOutEvent = "nexload:signed-out";

/** Tells session-bound client state (header account, cart, wishlist), here and in the other tabs, that the session ended. */
export function announceSignedOut(target: EventTarget = window): void {
  target.dispatchEvent(new Event(signedOutEvent));
  tellOtherTabs("signed-out");
}
