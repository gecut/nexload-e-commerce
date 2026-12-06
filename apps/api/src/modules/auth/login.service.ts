import type { SkippedCartItem } from "@repo/contracts/cms";

import type { ApiBaseContext, Session } from "@/shared/lib";

import {
  anonymousAssertionHeaders,
  clearCookie,
  clearLegacyCookie,
  cms,
  customerAssertionHeaders,
  GUEST_COOKIE,
  LEGACY_GUEST_COOKIE,
  LEGACY_SESSION_COOKIE,
  logApiError,
  readGuestId,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  signSession,
  writeCookie
} from "@/shared/lib";

/** Merges the guest cart into the customer cart; a failure is logged and the login goes on with nothing skipped. */
async function syncGuestCartOnLogin (
  context: ApiBaseContext,
  session: Session
): Promise<SkippedCartItem[]> {
  const anonymousSessionId = readGuestId(context.reqHeaders?.get("cookie") ?? null)?.value;

  if (!anonymousSessionId) return [];

  try {
    const headers = {
      ...anonymousAssertionHeaders(anonymousSessionId),
      ...customerAssertionHeaders(session),
    };
    const merged = await cms.operations.carts.merge(
      {
        anonymousSessionId,
        customerId: session.userId,
      }, { headers, }
    );
    clearCookie(
      context, GUEST_COOKIE, LEGACY_GUEST_COOKIE
    );

    return merged.skippedItems;
  } catch (error) {
    logApiError(
      {
        component: "rpc",
        durationMs: 0,
        event: "cart.merge",
        operation: "auth.mergeGuestCart",
      }, error, "Failed to merge guest cart on login"
    );

    return [];
  }
}

/** The optional login output field: present only when the merge skipped a line. */
function skippedCartItemsOutput (skippedCartItems: SkippedCartItem[]) {
  return skippedCartItems.length > 0 ? { skippedCartItems, } : {};
}

export function setCustomerSession (
  context: ApiBaseContext,
  session: Session
) {
  writeCookie(
    context, SESSION_COOKIE, signSession(session), SESSION_MAX_AGE_SECONDS
  );
  clearLegacyCookie(
    context, LEGACY_SESSION_COOKIE
  );
}

/** Every login ends here: the session is built from the login result, its cookie is set, and the guest cart merges into it. */
export async function logInCustomer (
  context: ApiBaseContext,
  login: Session
) {
  const session: Session = {
    displayName: login.displayName,
    phone: login.phone,
    profileComplete: login.profileComplete,
    sessionVersion: login.sessionVersion,
    userId: login.userId,
  };

  setCustomerSession(
    context, session
  );

  return skippedCartItemsOutput(await syncGuestCartOnLogin(
    context, session
  ));
}
