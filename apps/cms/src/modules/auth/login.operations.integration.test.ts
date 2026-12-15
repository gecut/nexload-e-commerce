import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { randomInt, randomUUID } from "node:crypto";
import test from "node:test";

import { createLocalReq } from "payload";

import {
  createFixtureCustomer,
  customerAssertionHeaders,
  fixtureOperationErrors,
  fixtureServiceUser,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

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
    const { authHandlers } = await import("./login.operations");
    const { hashCustomerPassword } = await import("./customer-credentials.service");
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
    const { authHandlers } = await import("./login.operations");
    const { customerHandlers } = await import("@/modules/customers");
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
    const { authHandlers } = await import("./login.operations");
    const { challengeCodeHash } = await import("./_challenge.service");
    const customer = await createFixtureCustomer(payload);
    const challengeToken = randomUUID();
    const code = "123456";

    await payload.create({
      collection: "auth-challenges",
      data: {
        attempts: 0,
        codeHash: challengeCodeHash(challengeToken, code),
        expiresAt: new Date(Date.now() + 5 * 60_000).toISOString(),
        phone: customer.phone,
        purpose: "reset-password",
        token: challengeToken,
      },
      overrideAccess: true,
    });
    const verified = await authHandlers.verifyOtp({
      errors: fixtureOperationErrors,
      input: { challengeToken, code, phone: customer.phone, },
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

  test("requestOtp returns a send code that verifyOtp accepts", async () => {
    const { authHandlers } = await import("./login.operations");
    const phone = uniquePhone();
    const result = await authHandlers.requestOtp({
      errors: fixtureOperationErrors,
      input: { phone, purpose: "login", },
      operation,
      req: await serviceReq(payload),
    });

    assert.deepEqual(Object.keys(result).sort(), ["challengeToken", "expiresAt", "send"]);
    assert.match(result.send?.code ?? "", /^\d{6}$/u);
    const verified = await authHandlers.verifyOtp({
      errors: fixtureOperationErrors,
      input: { challengeToken: result.challengeToken, code: result.send?.code ?? "", phone, },
      operation,
      req: await serviceReq(payload),
    });

    assert.equal(verified.phone, phone);
  });

  test("requestOtp in test OTP mode returns no send and 111111 verifies", async () => {
    const { authHandlers } = await import("./login.operations");
    const { cmsEnv } = await import("@/shared/lib");
    const phone = uniquePhone();
    const original = cmsEnv.testOtpEnabled;

    (cmsEnv as { testOtpEnabled: boolean }).testOtpEnabled = true;
    try {
      const result = await authHandlers.requestOtp({
        errors: fixtureOperationErrors,
        input: { phone, purpose: "login", },
        operation,
        req: await serviceReq(payload),
      });
      const verified = await authHandlers.verifyOtp({
        errors: fixtureOperationErrors,
        input: { challengeToken: result.challengeToken, code: "111111", phone, },
        operation,
        req: await serviceReq(payload),
      });

      assert.equal(result.send, null);
      assert.equal(verified.phone, phone);
    } finally {
      (cmsEnv as { testOtpEnabled: boolean }).testOtpEnabled = original;
    }
  });

  test("cancelChallenge deletes the challenge so a new requestOtp is allowed within 60 seconds", async () => {
    const { authHandlers } = await import("./login.operations");
    const phone = uniquePhone();
    const first = await authHandlers.requestOtp({
      errors: fixtureOperationErrors,
      input: { phone, purpose: "login", },
      operation,
      req: await serviceReq(payload),
    });

    await assert.rejects(
      authHandlers.requestOtp({
        errors: fixtureOperationErrors,
        input: { phone, purpose: "login", },
        operation,
        req: await serviceReq(payload),
      }),
      { code: "RATE_LIMITED", },
    );
    const cancelled = await authHandlers.cancelChallenge({
      errors: fixtureOperationErrors,
      input: { challengeToken: first.challengeToken, },
      operation,
      req: await serviceReq(payload),
    });
    const again = await authHandlers.requestOtp({
      errors: fixtureOperationErrors,
      input: { phone, purpose: "login", },
      operation,
      req: await serviceReq(payload),
    });

    assert.deepEqual(cancelled, { cancelled: true, });
    assert.ok(again.challengeToken);
  });

  test("cancelChallenge of an unknown token cancels nothing", async () => {
    const { authHandlers } = await import("./login.operations");
    const result = await authHandlers.cancelChallenge({
      errors: fixtureOperationErrors,
      input: { challengeToken: randomUUID(), },
      operation,
      req: await serviceReq(payload),
    });

    assert.deepEqual(result, { cancelled: false, });
  });

  test("cancelChallenge is service access only: a customer token is refused", async () => {
    const { cmsOperationAccess } = await import("@/shared/lib");
    const customer = await createFixtureCustomer(payload);
    const customerReq = await serviceReq(payload);

    customerReq.user = { ...customer, collection: "customers", status: "active", } as unknown as PayloadRequest["user"];

    assert.equal(await cmsOperationAccess.auth?.cancelChallenge?.({ req: customerReq, } as never), false);
    assert.equal(await cmsOperationAccess.auth?.cancelChallenge?.({ req: await serviceReq(payload), } as never), true);
  });

  test("requestOtp answers RATE_LIMITED once the phone reached the daily limit", async () => {
    const { authHandlers } = await import("./login.operations");
    const { readSmsSettings } = await import("@/modules/sms");
    const phone = uniquePhone();
    const { dailyLimitPerPhone } = await readSmsSettings(await serviceReq(payload));

    // Reset-password challenges count toward the daily limit but not toward the 60-second login limit.
    for (let index = 0; index < dailyLimitPerPhone; index += 1) {
      await payload.create({
        collection: "auth-challenges",
        data: {
          attempts: 0,
          codeHash: "unused",
          expiresAt: new Date(Date.now() + 5 * 60_000).toISOString(),
          phone,
          purpose: "reset-password",
          token: randomUUID(),
        },
        overrideAccess: true,
      });
    }

    await assert.rejects(
      authHandlers.requestOtp({
        errors: fixtureOperationErrors,
        input: { phone, purpose: "login", },
        operation,
        req: await serviceReq(payload),
      }),
      { code: "RATE_LIMITED", },
    );
  });
}
