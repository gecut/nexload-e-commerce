import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { randomInt } from "node:crypto";
import test from "node:test";

import { createLocalReq } from "payload";

import {
  createFixtureCustomer,
  customerAssertionHeaders,
  fixtureOperationErrors,
  fixtureServiceUser,
} from "../../test/commerce-fixtures";
import { integrationPayload } from "../../test/integration";

const payload = await integrationPayload();

const operation = undefined as never;

const unauthorized = { code: "UNAUTHORIZED", status: 401, };

async function serviceReq(database: Payload, headers = new Headers()): Promise<PayloadRequest> {
  const req = await createLocalReq({ context: { skipRevalidate: true, }, }, database);

  req.headers = headers;
  req.user = fixtureServiceUser() as unknown as PayloadRequest["user"];

  return req;
}

function uniquePhone(): string {
  return `+9893${String(randomInt(0, 100_000_000)).padStart(8, "0")}`;
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("a disabled customer with the correct password gets 401 from authenticatePassword", async () => {
    const { authHandlers } = await import("./auth.operations");
    const { hashCustomerPassword } = await import("./customer-credentials");
    const phone = uniquePhone();
    const password = "correct-password-1";

    await payload.create({
      collection: "customers",
      context: { skipRevalidate: true, },
      data: {
        passwordHash: await hashCustomerPassword(password),
        phone,
        sessionVersion: 1,
        status: "disabled",
      },
      overrideAccess: true,
    });

    await assert.rejects(
      authHandlers.authenticatePassword({
        errors: fixtureOperationErrors,
        input: { password, phone, },
        operation,
        req: await serviceReq(payload),
      }),
      unauthorized,
    );
  });

  test("revokeSessions returns version 2 for a new customer and a version 1 assertion then answers 401", async () => {
    const { authHandlers } = await import("./auth.operations");
    const { customerHandlers } = await import("../customers/customer.operations");
    const customer = await createFixtureCustomer(payload);
    const versionOne = await customerAssertionHeaders(customer.id, 1);

    const revoked = await authHandlers.revokeSessions({
      errors: fixtureOperationErrors,
      input: { customerId: customer.id, },
      operation,
      req: await serviceReq(payload, versionOne),
    });

    assert.deepEqual(revoked, { sessionVersion: 2, });

    await assert.rejects(
      customerHandlers.getSessionProfile({
        errors: fixtureOperationErrors,
        input: { customerId: customer.id, },
        operation,
        req: await serviceReq(payload, versionOne),
      }),
      unauthorized,
    );

    const profile = await customerHandlers.getSessionProfile({
      errors: fixtureOperationErrors,
      input: { customerId: customer.id, },
      operation,
      req: await serviceReq(payload, await customerAssertionHeaders(customer.id, 2)),
    });

    assert.deepEqual(profile, {
      displayName: "مشتری آزمایشی",
      phone: customer.phone,
      profileComplete: true,
      userId: customer.id,
    });
  });

  test("setPassword increases the session version", async () => {
    const { authHandlers } = await import("./auth.operations");
    const customer = await createFixtureCustomer(payload);
    const challenge = await authHandlers.requestOtp({
      errors: fixtureOperationErrors,
      input: { phone: customer.phone, purpose: "set-password", },
      operation,
      req: await serviceReq(payload),
    });
    const verified = await authHandlers.verifyOtp({
      errors: fixtureOperationErrors,
      input: { challengeToken: challenge.challengeToken, code: challenge.deliveryCode, phone: customer.phone, },
      operation,
      req: await serviceReq(payload),
    });

    assert.equal(verified.sessionVersion, 1);

    const result = await authHandlers.setPassword({
      errors: fixtureOperationErrors,
      input: { password: "new-password-1", verificationToken: verified.verificationToken, },
      operation,
      req: await serviceReq(payload),
    });
    const stored = await payload.findByID({ collection: "customers", depth: 0, id: customer.id, overrideAccess: true, });

    assert.deepEqual(result, { sessionVersion: 2, userId: customer.id, });
    assert.equal(stored.sessionVersion, 2);
  });
}
