import type { PayloadRequest } from "payload";

import { createHmac, timingSafeEqual } from "node:crypto";

import type { Customer } from "../generated/payload-types";

import { cmsEnv } from "../lib/env";

const MAX_ASSERTION_AGE_SECONDS = 60;
const SESSION_VERSION_PATTERN = /^[1-9]\d*$/u;

type AccessErrors = { FORBIDDEN(): Error; UNAUTHORIZED(): Error };

function constantTimeEqual(actual: string, expected: string): boolean {
  const actualBuffer = Buffer.from(actual);
  const expectedBuffer = Buffer.from(expected);

  return actualBuffer.length === expectedBuffer.length
    && timingSafeEqual(actualBuffer, expectedBuffer);
}

/** `now` is epoch milliseconds; `issuedAt` is epoch seconds. */
function isFresh(issuedAt: string, now: number): boolean {
  const issuedAtNumber = Number(issuedAt);

  return Number.isInteger(issuedAtNumber)
    && Math.abs(Math.floor(now / 1_000) - issuedAtNumber) <= MAX_ASSERTION_AGE_SECONDS;
}

function sign(secret: string, value: string): string {
  return createHmac("sha256", secret).update(value)
    .digest("base64url");
}

/** Reads a signed customer assertion; returns its session version, or `null` when it is missing, stale or badly signed. */
export function readCustomerAssertion(input: {
  expectedCustomerId: number | string;
  headers: Headers;
  now: number;
  secret: string;
}): { sessionVersion: number } | null {
  const customerId = input.headers.get("x-customer-id");
  const issuedAt = input.headers.get("x-customer-issued-at");
  const sessionVersion = input.headers.get("x-customer-session-version");
  const signature = input.headers.get("x-customer-signature");

  if (!customerId || !issuedAt || !sessionVersion || !signature) return null;
  if (customerId !== String(input.expectedCustomerId)) return null;
  if (!SESSION_VERSION_PATTERN.test(sessionVersion)) return null;

  const version = Number(sessionVersion);

  if (!Number.isSafeInteger(version) || !isFresh(issuedAt, input.now)) return null;

  const expected = sign(input.secret, `${customerId}:${sessionVersion}:${issuedAt}`);

  return constantTimeEqual(signature, expected) ? { sessionVersion: version } : null;
}

function hasValidAnonymousAssertion(headers: Headers, expectedAnonymousSessionId: string, now: number, secret: string): boolean {
  const anonymousId = headers.get("x-anonymous-session-id");
  const issuedAt = headers.get("x-customer-issued-at");
  const signature = headers.get("x-anonymous-signature")
    ?? headers.get("x-customer-signature");

  if (!anonymousId || !issuedAt || !signature) return false;
  if (anonymousId !== expectedAnonymousSessionId) return false;
  if (!isFresh(issuedAt, now)) return false;

  return constantTimeEqual(signature, sign(secret, `anon:${anonymousId}:${issuedAt}`));
}

/** Throws errors.FORBIDDEN() for a missing or wrong assertion, errors.UNAUTHORIZED() for a customer that is not active or whose version differs. */
export async function requireCustomer<E extends AccessErrors>(
  req: PayloadRequest,
  errors: E,
  customerId: number | string,
): Promise<Customer> {
  const assertion = readCustomerAssertion({
    expectedCustomerId: customerId,
    headers: req.headers,
    now: Date.now(),
    secret: cmsEnv.customerAssertionSecret,
  });

  if (!assertion) throw errors.FORBIDDEN();

  // The session version field is not readable through access control.
  const found = await req.payload.find({
    collection: "customers",
    depth: 0,
    limit: 1,
    overrideAccess: true,
    req,
    where: { id: { equals: customerId } },
  });
  const customer = found.docs[0];

  if (
    !customer
    || customer.status !== "active"
    || customer.sessionVersion !== assertion.sessionVersion
  ) {
    throw errors.UNAUTHORIZED();
  }

  return customer;
}

export type CartOwner = {
  anonymousSessionId?: string;
  customerId?: number | string;
};

/** A customer owner goes through `requireCustomer`; a guest owner needs a valid anonymous assertion. */
export async function requireCartOwner<E extends AccessErrors>(
  req: PayloadRequest,
  errors: E,
  owner: CartOwner,
): Promise<void> {
  if (owner.customerId !== undefined) {
    await requireCustomer(req, errors, owner.customerId);

    return;
  }
  if (
    owner.anonymousSessionId !== undefined
    && hasValidAnonymousAssertion(req.headers, owner.anonymousSessionId, Date.now(), cmsEnv.customerAssertionSecret)
  ) {
    return;
  }

  throw errors.FORBIDDEN();
}
