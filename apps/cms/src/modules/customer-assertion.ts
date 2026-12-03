import type { PayloadRequest } from "payload";

import { createHmac, timingSafeEqual } from "node:crypto";

import { cmsEnv } from "../lib/env";

const MAX_ASSERTION_AGE_SECONDS = 60;

function constantTimeEqual(actual: string, expected: string): boolean {
  const actualBuffer = Buffer.from(actual);
  const expectedBuffer = Buffer.from(expected);

  return actualBuffer.length === expectedBuffer.length
    && timingSafeEqual(actualBuffer, expectedBuffer);
}

export function hasValidCustomerAssertion(
  req: PayloadRequest,
  expectedCustomerId: number | string,
): boolean {
  const customerId = req.headers.get("x-customer-id");
  const issuedAt = req.headers.get("x-customer-issued-at");
  const signature = req.headers.get("x-customer-signature");

  if (!customerId || !issuedAt || !signature) return false;
  if (customerId !== String(expectedCustomerId)) return false;

  const issuedAtNumber = Number(issuedAt);
  const now = Math.floor(Date.now() / 1_000);

  if (
    !Number.isInteger(issuedAtNumber)
    || Math.abs(now - issuedAtNumber) > MAX_ASSERTION_AGE_SECONDS
  ) return false;

  const expected = createHmac("sha256", cmsEnv.customerAssertionSecret)
    .update(`${customerId}:${issuedAt}`)
    .digest("base64url");

  return constantTimeEqual(signature, expected);
}

export type CartOwner = {
  anonymousSessionId?: string;
  customerId?: number | string;
};

export function hasValidCartOwnerAssertion(
  req: PayloadRequest,
  owner: CartOwner,
): boolean {
  if (owner.customerId !== undefined) {
    return hasValidCustomerAssertion(req, owner.customerId);
  }
  if (owner.anonymousSessionId !== undefined) {
    const anonymousId = req.headers.get("x-anonymous-session-id");
    const issuedAt = req.headers.get("x-customer-issued-at");
    const signature = req.headers.get("x-anonymous-signature")
      ?? req.headers.get("x-customer-signature");

    if (!anonymousId || !issuedAt || !signature) return false;
    if (anonymousId !== String(owner.anonymousSessionId)) return false;

    const issuedAtNumber = Number(issuedAt);
    const now = Math.floor(Date.now() / 1_000);

    if (
      !Number.isInteger(issuedAtNumber)
      || Math.abs(now - issuedAtNumber) > MAX_ASSERTION_AGE_SECONDS
    ) return false;

    const expected = createHmac("sha256", cmsEnv.customerAssertionSecret)
      .update(`anon:${anonymousId}:${issuedAt}`)
      .digest("base64url");

    return constantTimeEqual(signature, expected);
  }

  return false;
}

