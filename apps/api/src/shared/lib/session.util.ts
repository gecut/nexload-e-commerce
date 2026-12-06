import { createHmac } from "node:crypto";

import { match, P } from "ts-pattern";

import { createJwt } from "@nexload-sdk/jwt";

import { apiEnv } from "./env.constants";

export type Session = {
  displayName: string | null
  phone: string
  profileComplete: boolean
  sessionVersion: number
  userId: string | number
};

/** Tokens signed before the session version existed carry no `sessionVersion`. */
type SessionClaims = Omit<Session, "sessionVersion"> & { sessionVersion?: number };

const sessionJwt = createJwt<SessionClaims>({
  policy: {
    audience: "nexload-commerce-web",
    expiresIn: 60 * 60 * 24 * 7,
    issuer: "nexload-commerce-api",
  },
  secret: apiEnv.sessionSecret,
});

export function signSession (session: Session): string {
  const payload: Session = {
    displayName: session.displayName ?? null,
    phone: session.phone,
    profileComplete: Boolean(session.profileComplete),
    sessionVersion: session.sessionVersion,
    userId: session.userId,
  };

  return sessionJwt.sign(payload);
}

export function verifySession (token: string): Session | null {
  try {
    const session = sessionJwt.verify(token);
    // A token signed before the session version existed is version 1.
    const sessionVersion = session.sessionVersion ?? 1;

    if (!Number.isSafeInteger(sessionVersion) || sessionVersion < 1) return null;

    return {
      displayName: typeof session.displayName === "string" ? session.displayName : null,
      phone: session.phone,
      profileComplete: session.profileComplete === true,
      sessionVersion,
      userId: session.userId,
    };
  } catch {
    return null;
  }
}

export function customerAssertionHeaders (session: Pick<Session, "sessionVersion" | "userId">): Record<string, string> {
  const issuedAt = String(Math.floor(Date.now() / 1_000));
  const value = `${session.userId}:${session.sessionVersion}:${issuedAt}`;
  const signature = createHmac(
    "sha256", apiEnv.customerAssertionSecret
  )
    .update(value)
    .digest("base64url");

  return {
    "x-customer-id": String(session.userId),
    "x-customer-issued-at": issuedAt,
    "x-customer-session-version": String(session.sessionVersion),
    "x-customer-signature": signature,
  };
}

/** Whose cart a request works on. A customer owner always carries the session version its assertion signs. */
export type CartOwner =
  | { anonymousSessionId: string }
  | { customerId: string | number; sessionVersion: number };

/** The owner part of a CMS cart input: the id only, because session data never goes into CMS inputs (R-8). */
export function cartOwnerInput (owner: CartOwner): { anonymousSessionId: string } | { customerId: string | number } {
  return match(owner)
    .with(
      { customerId: P.union(P.string, P.number), }, ({ customerId, }) => ({ customerId, })
    )
    .with(
      { anonymousSessionId: P.string, }, ({ anonymousSessionId, }) => ({ anonymousSessionId, })
    )
    .exhaustive();
}

export function anonymousAssertionHeaders (anonymousSessionId: string): Record<string, string> {
  const issuedAt = String(Math.floor(Date.now() / 1_000));
  const value = `anon:${anonymousSessionId}:${issuedAt}`;
  const signature = createHmac(
    "sha256", apiEnv.customerAssertionSecret
  )
    .update(value)
    .digest("base64url");

  return {
    "x-anonymous-session-id": anonymousSessionId,
    "x-anonymous-signature": signature,
    "x-customer-issued-at": issuedAt,
    "x-customer-signature": signature,
  };
}

export function cartOwnerAssertionHeaders (owner: CartOwner): Record<string, string> {
  return match(owner)
    .with(
      { customerId: P.union(P.string, P.number), }, ({ customerId, sessionVersion, }) => customerAssertionHeaders({
        sessionVersion,
        userId: customerId,
      })
    )
    .with(
      { anonymousSessionId: P.string, }, ({ anonymousSessionId, }) => anonymousAssertionHeaders(anonymousSessionId)
    )
    .exhaustive();
}
