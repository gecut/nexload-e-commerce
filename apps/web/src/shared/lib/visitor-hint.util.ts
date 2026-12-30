export type VisitorHint = { cart: boolean; session: boolean };

/**
 * What the readable companions of the session and the guest cookie tell (`apps/api/src/shared/lib/session-cookie.util.ts`).
 * They only save a call that is known to answer "nobody": the API decides about the session and the cart.
 */
export function visitorHint(cookie: string): VisitorHint {
  const names = new Set(cookie.split(";").map((part) => part.trim()));
  const session = names.has("nexload_sid_set=1");

  return { cart: session || names.has("nexload_gid_set=1"), session };
}
