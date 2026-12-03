import { createHmac } from "node:crypto";

import { createJwt } from "@nexload-sdk/jwt";

import { apiEnv } from "./env";

export type Session = {
  displayName: string | null
  phone: string
  profileComplete: boolean
  userId: string | number
};

const sessionJwt = createJwt<Session>({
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
    userId: session.userId,
  };

  return sessionJwt.sign(payload);
}

export function verifySession (token: string): Session | null {
  try {
    const session = sessionJwt.verify(token);

    return {
      displayName: typeof session.displayName === "string" ? session.displayName : null,
      phone: session.phone,
      profileComplete: session.profileComplete === true,
      userId: session.userId,
    };
  } catch {
    return null;
  }
}

export function customerAssertionHeaders (session: Session): Record<string, string> {
  const issuedAt = String(Math.floor(Date.now() / 1_000));
  const value = `${session.userId}:${issuedAt}`;
  const signature = createHmac(
    "sha256", apiEnv.customerAssertionSecret
  )
    .update(value)
    .digest("base64url");

  return {
    "x-customer-id": String(session.userId),
    "x-customer-issued-at": issuedAt,
    "x-customer-signature": signature,
  };
}

export type CartOwner = {
  anonymousSessionId?: string
  customerId?: string | number
};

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
  if (owner.customerId !== undefined) {
    return customerAssertionHeaders({ userId: owner.customerId, } as Session);
  }
  if (owner.anonymousSessionId !== undefined) {
    return anonymousAssertionHeaders(owner.anonymousSessionId);
  }

  return {};
}
