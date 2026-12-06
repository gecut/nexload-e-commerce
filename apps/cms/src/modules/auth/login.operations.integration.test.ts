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

  test("requestOtp with SMS off outside production keeps the challenge and never returns the code", async () => {
    const { authHandlers } = await import("./login.operations");
    const phone = uniquePhone();

    await payload.updateGlobal({ data: { enabled: false, }, overrideAccess: true, slug: "sms-settings", });
    const result = await authHandlers.requestOtp({
      errors: fixtureOperationErrors,
      input: { phone, purpose: "login", },
      operation,
      req: await serviceReq(payload),
    });
    const stored = await payload.count({
      collection: "auth-challenges",
      overrideAccess: true,
      where: { token: { equals: result.challengeToken, }, },
    });

    assert.deepEqual(Object.keys(result).sort(), ["challengeToken", "delivery", "expiresAt"]);
    assert.equal(result.delivery, "skipped");
    assert.equal(stored.totalDocs, 1);
  });

  test("a login code send that throws deletes the challenge and answers failed", async () => {
    const { sendLoginCode } = await import("./send-login-code.service");
    const challenge = await payload.create({
      collection: "auth-challenges",
      data: {
        attempts: 0,
        codeHash: "unused",
        expiresAt: new Date(Date.now() + 5 * 60_000).toISOString(),
        phone: uniquePhone(),
        purpose: "login",
        token: randomUUID(),
      },
      overrideAccess: true,
    });

    const delivery = await sendLoginCode(
      await serviceReq(payload),
      challenge.id,
      () => Promise.reject(new Error("SMS_RECEPTOR_INVALID")),
      "development",
    );
    const stored = await payload.count({
      collection: "auth-challenges",
      overrideAccess: true,
      where: { id: { equals: challenge.id, }, },
    });

    assert.equal(delivery, "failed");
    assert.equal(stored.totalDocs, 0);
  });

  test("requestOtp inside an open transaction throws before any challenge is created", async () => {
    const { authHandlers } = await import("./login.operations");
    const phone = uniquePhone();
    const req = await serviceReq(payload);

    req.transactionID = "open-transaction";
    await assert.rejects(
      authHandlers.requestOtp({ errors: fixtureOperationErrors, input: { phone, purpose: "login", }, operation, req, }),
      { message: "LOGIN_CODE_SEND_INSIDE_TRANSACTION", },
    );
    const stored = await payload.count({
      collection: "auth-challenges",
      overrideAccess: true,
      where: { phone: { equals: phone, }, },
    });

    assert.equal(stored.totalDocs, 0);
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
