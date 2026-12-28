import { implement, ORPCError } from "@orpc/server";
import { apiContract } from "@repo/contracts/api";
import { match, P } from "ts-pattern";

import { isDefinedError } from "@nexload-sdk/payload-operations/errors";

import type { ApiAuthContext, ApiBaseContext, ApiCartContext } from "./procedure.types";
import type { CartOwner, Session } from "./session.util";

import { cmsMappedErrorCodes } from "./_cms-error.constants";
import {
  clearCookie,
  clearLegacyCookie,
  writeCookie
} from "./cookie-writer.util";
import { apiEnv } from "./env.constants";
import { logApiError, logApiRefusal } from "./logging.service";
import { clientIdentity } from "./rate-limit.service";
import {
  GUEST_COOKIE,
  GUEST_MAX_AGE_SECONDS,
  LEGACY_GUEST_COOKIE,
  LEGACY_SESSION_COOKIE,
  readGuestId,
  readSessionToken,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS
} from "./session-cookie.util";
import {
  cartOwnerAssertionHeaders,
  customerAssertionHeaders,
  verifySession
} from "./session.util";

export function requestClientIdentity (context: ApiBaseContext): string {
  return clientIdentity({
    headers: context.reqHeaders,
    remoteAddress: context.clientAddress,
    trustedHeader: apiEnv.trustedProxyHeader,
  });
}

/** Resolves the session; a valid legacy cookie moves to the new name, and a legacy cookie is always cleared. */
function resolveSession (context: ApiBaseContext): Session | null {
  const found = readSessionToken(context.reqHeaders?.get("cookie") ?? null);
  const session = found ? verifySession(found.token) : null;

  if (found?.legacy) {
    if (session) writeCookie(
      context, SESSION_COOKIE, found.token, SESSION_MAX_AGE_SECONDS
    );
    clearLegacyCookie(
      context, LEGACY_SESSION_COOKIE
    );
  }

  return session;
}

export const apiBase = implement(apiContract).$context<ApiBaseContext>();
const requestLogging = apiBase.middleware(async ({ next, path, }) => {
  const startedAt = Date.now();

  try {
    return await next();
  } catch (error) {
    const fields = {
      component: "rpc",
      durationMs: Math.max(
        0, Date.now() - startedAt
      ),
      event: "api.procedure",
      operation: path.join(".").slice(
        0, 256
      ),
    };

    // An oRPC error below 500 is an answer the client expects. Everything else reaches the client as a 5xx.
    if (error instanceof ORPCError && error.status < 500) {
      logApiRefusal(
        fields, error, "API procedure refused"
      );
    } else {
      logApiError(
        fields, error, "API procedure failed"
      );
    }
    throw error;
  }
});
/**
 * A declared CMS error whose code the API contract also declares answers with that code; every other error passes
 * unchanged. The CMS error data reaches the client only when the procedure declares a data schema for that code,
 * and oRPC checks it against that schema.
 */
const cmsErrors = apiBase.middleware(async ({ errors, next, procedure, }) => {
  try {
    return await next();
  } catch (error) {
    if (!isDefinedError(error)) throw error;

    // The CMS code is an open string: only the codes the API contract declares are mapped.
    return match(error.code)
      .with(
        P.union(...cmsMappedErrorCodes),
        (code) => {
          const declaresData = procedure["~orpc"].errorMap[code]?.data !== undefined;
          // Safe: the data type of each constructor is only known per procedure, and oRPC validates the data
          // against the declared schema before it answers; data that fails turns the error into an undefined one.
          const construct = errors[code] as (options: { cause: unknown; data?: unknown }) => Error;

          throw construct(declaresData ? { cause: error, data: error.data, } : { cause: error, });
        }
      )
      .otherwise(() => { throw error; });
  }
});
/** A CMS 401 means the session was revoked: the cookie is cleared and the caller gets 401. Other errors pass unchanged. */
async function endRevokedSession<T> (
  context: ApiBaseContext,
  unauthorized: () => Error,
  run: () => T
): Promise<Awaited<T>> {
  try {
    return await run();
  } catch (error) {
    if (!isDefinedError(
      error, "UNAUTHORIZED"
    )) throw error;
    clearCookie(
      context, SESSION_COOKIE, LEGACY_SESSION_COOKIE
    );
    throw unauthorized();
  }
}

const authenticated = apiBase.middleware(async ({ context, errors, next, }) => {
  const session = resolveSession(context);

  if (!session) throw errors.UNAUTHORIZED();

  return endRevokedSession(
    context, () => errors.UNAUTHORIZED(), () => next({ context: { ...context, session, } satisfies ApiAuthContext, })
  );
});

const cartSession = apiBase.middleware(async ({ context, errors, next, }) => {
  const session = resolveSession(context);
  let cartOwner: CartOwner;

  if (session) {
    cartOwner = { customerId: session.userId, sessionVersion: session.sessionVersion, };
  } else {
    const guest = readGuestId(context.reqHeaders?.get("cookie") ?? null);
    const anonymousSessionId = guest?.value ?? crypto.randomUUID();

    if (!guest || guest.legacy) writeCookie(
      context, GUEST_COOKIE, anonymousSessionId, GUEST_MAX_AGE_SECONDS
    );
    if (guest?.legacy) clearLegacyCookie(
      context, LEGACY_GUEST_COOKIE
    );
    cartOwner = { anonymousSessionId, };
  }

  const proceed = () => next({
    context: {
      ...context,
      cartOwner,
      session,
    },
  });

  return session
    ? endRevokedSession(
      context, () => errors.UNAUTHORIZED(), proceed
    )
    : proceed();
});

export const publicProcedures = apiBase.use(requestLogging).use(cmsErrors);
export const protectedProcedures = apiBase.use(requestLogging).use(cmsErrors).use(authenticated);
export const cartProcedures = apiBase.use(requestLogging).use(cmsErrors).use(cartSession);

export function customerCmsOptions (context: ApiAuthContext) {
  return { headers: customerAssertionHeaders(context.session), };
}

export function cartCmsOptions (context: ApiCartContext) {
  return { headers: cartOwnerAssertionHeaders(context.cartOwner), };
}
