import type { SessionChange } from "./session-change.hook.client";

/**
 * What a page out of the back/forward cache missed, or null. The hint does not say which member is signed in, so a page
 * of a member counts as another sign-in. `wasMember`: what the page still shows.
 */
export function missedSessionChange({ isMember, wasMember }: { isMember: boolean; wasMember: boolean }): null | SessionChange {
  if (isMember) return "signed-in";

  return wasMember ? "signed-out" : null;
}
