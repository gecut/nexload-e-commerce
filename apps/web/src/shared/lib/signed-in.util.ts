import { tellOtherTabs } from "./tabs.service";

/** Window event fired when a visitor signed in without leaving the storefront (the account gate, an inline sign-in), or in another tab. */
export const signedInEvent = "nexload:signed-in";

/**
 * Tells session-bound client state that a member session started, so it loads the member's data:
 * the header account, the merged cart and the wishlist. The storefront layout stays mounted across
 * a sign-in, so nothing reloads on its own. The other tabs hear it too: they share the session.
 */
export function announceSignedIn(target?: EventTarget): void {
  // No window during a server render or a unit test: there is no client state to tell.
  if (!target && typeof window === "undefined") return;
  (target ?? window).dispatchEvent(new Event(signedInEvent));
  tellOtherTabs("signed-in");
}
