import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { randomInt, randomUUID } from "node:crypto";
import test from "node:test";

import { createLocalReq } from "payload";

import { CMSOperationError } from "@nexload-sdk/payload-operations/errors";
import { normalizeIranMobile } from "@nexload-sdk/persian";

import type { Customer } from "../../generated/payload-types";

import {
  createFixtureCustomer,
  customerAssertionHeaders,
  fixtureOperationErrors,
  fixtureServiceUser,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const operation = undefined as never;

const accountError = (code: string, status: number) => (options?: { cause?: unknown }) => new CMSOperationError({
  cause: options?.cause,
  code,
  defined: true,
  message: code,
  status,
});

/** The errors that the phone and password change declare. */
const errors = {
  ...fixtureOperationErrors,
  PHONE_IN_USE: accountError("PHONE_IN_USE", 409),
  WRONG_CODE: accountError("WRONG_CODE", 400),
  WRONG_PROOF: accountError("WRONG_PROOF", 400),
} as never;

const PASSWORD = "current-password-1";
const NEW_PASSWORD = "another-password-2";

const uniquePhone = (): string => `+9893${String(randomInt(0, 100_000_000)).padStart(8, "0")}`;

/** Another code than the given one. */
const wrong = (code: string): string => String((Number(code) + 1) % 1_000_000).padStart(6, "0");

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const { authHandlers } = await import("./login.operations");
  const { hashCustomerPassword, verifyCustomerPassword } = await import("./customer-credentials.service");
  const passwordHash = await hashCustomerPassword(PASSWORD);

  /** A request of `apps/api` for the customer, whose browser holds a session of this version. */
  async function sessionReq(customer: Pick<Customer, "id">, sessionVersion = 1): Promise<PayloadRequest> {
    const req = await createLocalReq({ context: { skipRevalidate: true } }, database);

    req.headers = await customerAssertionHeaders(customer.id, sessionVersion);
    req.user = fixtureServiceUser() as unknown as PayloadRequest["user"];

    return req;
  }

  const stored = (customer: Pick<Customer, "id">) => (
    database.findByID({ collection: "customers", depth: 0, id: customer.id, overrideAccess: true })
  );

  async function customerWithPassword(): Promise<Customer> {
    const customer = await createFixtureCustomer(database);

    return database.update({
      collection: "customers",
      context: { skipRevalidate: true },
      data: { passwordHash },
      id: customer.id,
      overrideAccess: true,
    });
  }

  async function identityCode(customer: Customer): Promise<string> {
    const { send } = await authHandlers.requestIdentityCode({
      errors, input: { customerId: customer.id }, operation, req: await sessionReq(customer),
    });

    assert.ok(send);

    return send.code;
  }

  type Proof = { code: string; kind: "code" } | { kind: "password"; password: string };

  const passwordProof = (password = PASSWORD): Proof => ({ kind: "password", password });
  const codeProof = (code: string): Proof => ({ code, kind: "code" });

  const requestPhone = async (customer: Customer, phone: string, proof: Proof) => authHandlers.requestPhoneChange({
    errors, input: { customerId: customer.id, phone, proof }, operation, req: await sessionReq(customer),
  });

  const confirmPhone = async (customer: Customer, phone: string, code: string, sessionVersion = 1) => (
    authHandlers.confirmPhoneChange({
      errors, input: { code, customerId: customer.id, phone }, operation, req: await sessionReq(customer, sessionVersion),
    })
  );

  const changePassword = async (customer: Customer, proof: Proof, sessionVersion = 1) => authHandlers.changePassword({
    errors,
    input: { customerId: customer.id, newPassword: NEW_PASSWORD, proof },
    operation,
    req: await sessionReq(customer, sessionVersion),
  });

  async function newNumberCode(customer: Customer, phone: string): Promise<string> {
    const { send } = await requestPhone(customer, phone, passwordProof());

    assert.ok(send);

    return send.code;
  }

  /** The words for what was changed in the `account-changed` messages of a phone. */
  async function notices(phone: string): Promise<unknown[]> {
    const { docs } = await database.find({
      collection: "sms-messages",
      depth: 0,
      overrideAccess: true,
      pagination: false,
      where: {
        and: [{ receptor: { equals: normalizeIranMobile(phone) } }, { template: { equals: "account-changed" } }],
      },
    });

    return docs.map(({ tokens }) => (tokens as { token: string }).token);
  }

  /** Nothing about the sign-in of the customer changed, and nobody was told that it did. */
  async function assertUnchanged(customer: Customer): Promise<void> {
    const now = await stored(customer);

    assert.equal(now.phone, customer.phone);
    assert.equal(now.passwordHash, customer.passwordHash);
    assert.equal(now.sessionVersion, 1);
    assert.deepEqual(await notices(customer.phone), []);
  }

  async function challengesOf(customer: Customer, purpose: "change-phone" | "confirm-identity") {
    const { docs } = await database.find({
      collection: "auth-challenges",
      depth: 0,
      overrideAccess: true,
      pagination: false,
      sort: "id",
      where: { and: [{ customer: { equals: customer.id } }, { purpose: { equals: purpose } }] },
    });

    return docs;
  }

  /** Moves the codes of the customer into the past, as if so many milliseconds went by. */
  async function letTimePass(customer: Customer, milliseconds: number): Promise<void> {
    for (const purpose of ["change-phone", "confirm-identity"] as const) {
      for (const { createdAt, expiresAt, id } of await challengesOf(customer, purpose)) {
        await database.update({
          collection: "auth-challenges",
          data: {
            createdAt: new Date(Date.parse(createdAt) - milliseconds).toISOString(),
            expiresAt: new Date(Date.parse(expiresAt) - milliseconds).toISOString(),
          },
          id,
          overrideAccess: true,
        });
      }
    }
  }

  test("a password change with the current password ends the other sessions and tells the customer", async () => {
    const customer = await customerWithPassword();

    assert.deepEqual(await changePassword(customer, passwordProof()), { sessionVersion: 2 });
    const now = await stored(customer);

    assert.equal(await verifyCustomerPassword(NEW_PASSWORD, now.passwordHash ?? ""), true);
    assert.equal(now.sessionVersion, 2);
    assert.deepEqual(await notices(customer.phone), ["رمز"]);
    await assert.rejects(changePassword(customer, passwordProof(NEW_PASSWORD)), { code: "UNAUTHORIZED" });
  });

  test("a code to the current number sets a first password, and the code is good once", async () => {
    const customer = await createFixtureCustomer(database);
    const code = await identityCode(customer);

    assert.deepEqual(await changePassword(customer, codeProof(code)), { sessionVersion: 2 });
    await assert.rejects(changePassword(customer, codeProof(code), 2), { code: "WRONG_PROOF" });
    assert.equal((await stored(customer)).sessionVersion, 2);
  });

  test("the identity code goes to the current number of the customer", async () => {
    const customer = await createFixtureCustomer(database);
    const result = await authHandlers.requestIdentityCode({
      errors, input: { customerId: customer.id }, operation, req: await sessionReq(customer),
    });

    assert.equal(result.phone, customer.phone);
    assert.match(result.send?.code ?? "", /^\d{6}$/u);
  });

  test("a phone change needs the code of the new number, and the old number gets the message", async () => {
    const customer = await customerWithPassword();
    const phone = uniquePhone();
    const requested = await requestPhone(customer, `0${phone.slice(3)}`, passwordProof());

    assert.equal(requested.phone, phone);
    assert.equal((await stored(customer)).phone, customer.phone);
    assert.deepEqual(await confirmPhone(customer, phone, requested.send?.code ?? ""), { phone, sessionVersion: 2 });
    const now = await stored(customer);

    assert.equal(now.phone, phone);
    assert.ok(now.phoneVerifiedAt);
    assert.deepEqual(await notices(customer.phone), ["شماره"]);
    assert.deepEqual(await notices(phone), []);
  });

  test("without a password two codes change the phone", async () => {
    const customer = await createFixtureCustomer(database);
    const phone = uniquePhone();
    const { send } = await requestPhone(customer, phone, codeProof(await identityCode(customer)));

    assert.equal((await confirmPhone(customer, phone, send?.code ?? "")).phone, phone);
  });

  test("a wrong password changes nothing, never signs out, and locks after five tries", async () => {
    const customer = await customerWithPassword();

    for (let attempt = 0; attempt < 5; attempt += 1) {
      await assert.rejects(changePassword(customer, passwordProof("not-the-password")), { code: "WRONG_PROOF" });
    }
    await assert.rejects(changePassword(customer, passwordProof()), { code: "RATE_LIMITED" });
    await assert.rejects(requestPhone(customer, uniquePhone(), passwordProof()), { code: "RATE_LIMITED" });
    await assertUnchanged(customer);
  });

  test("parallel wrong passwords are all counted, on the proof and on the sign-in", async () => {
    const [proving, signingIn] = [await customerWithPassword(), await customerWithPassword()];

    await Promise.allSettled(Array.from({ length: 5 }, () => changePassword(proving, passwordProof("not-the-password"))));
    await Promise.allSettled(Array.from({ length: 5 }, async () => authHandlers.authenticatePassword({
      errors, input: { password: "not-the-password", phone: signingIn.phone }, operation, req: await sessionReq(signingIn),
    })));

    for (const customer of [proving, signingIn]) {
      const { passwordFailedAttempts, passwordLockUntil } = await stored(customer);

      assert.equal(passwordFailedAttempts, 5);
      assert.ok(passwordLockUntil);
    }
  });

  test("a customer without a password cannot prove anything with one", async () => {
    const customer = await createFixtureCustomer(database);

    await assert.rejects(changePassword(customer, passwordProof()), { code: "WRONG_PROOF" });
    await assertUnchanged(customer);
  });

  test("wrong identity codes stay counted, and after five the right one is refused too", async () => {
    const customer = await customerWithPassword();
    const code = await identityCode(customer);

    for (let attempt = 0; attempt < 5; attempt += 1) {
      await assert.rejects(changePassword(customer, codeProof(wrong(code))), { code: "WRONG_PROOF" });
    }
    assert.equal((await challengesOf(customer, "confirm-identity"))[0]?.attempts, 5);
    await assert.rejects(changePassword(customer, codeProof(code)), { code: "RATE_LIMITED" });
    await assertUnchanged(customer);
  });

  test("wrong codes of the new number stay counted, and after five the right one is refused too", async () => {
    const customer = await customerWithPassword();
    const phone = uniquePhone();
    const code = await newNumberCode(customer, phone);

    for (let attempt = 0; attempt < 5; attempt += 1) {
      await assert.rejects(confirmPhone(customer, phone, wrong(code)), { code: "WRONG_CODE" });
    }
    await assert.rejects(confirmPhone(customer, phone, code), { code: "RATE_LIMITED" });
    await assertUnchanged(customer);
  });

  test("a code is good for its own purpose, customer and number only", async () => {
    const [owner, thief] = [await customerWithPassword(), await customerWithPassword()];
    const [phone, otherPhone] = [uniquePhone(), uniquePhone()];
    const ownerIdentity = await identityCode(owner);
    const ownerPhoneCode = await newNumberCode(owner, phone);

    // The code of the owner in the session of somebody else.
    await assert.rejects(changePassword(thief, codeProof(ownerIdentity)), { code: "WRONG_PROOF" });
    await assert.rejects(confirmPhone(thief, phone, ownerPhoneCode), { code: "WRONG_CODE" });
    // The code of one number for another number.
    await assert.rejects(confirmPhone(owner, otherPhone, ownerPhoneCode), { code: "WRONG_CODE" });
    // The code of one step in the other step.
    await assert.rejects(confirmPhone(owner, owner.phone, ownerIdentity), { code: "WRONG_CODE" });
    if (ownerPhoneCode !== ownerIdentity) {
      await assert.rejects(changePassword(owner, codeProof(ownerPhoneCode)), { code: "WRONG_PROOF" });
    }
    await assertUnchanged(owner);
    await assertUnchanged(thief);
  });

  test("a sign-in code neither proves an identity nor confirms a new number", async () => {
    const customer = await customerWithPassword();
    const phone = uniquePhone();
    const own = await authHandlers.requestOtp({
      errors, input: { phone: customer.phone, purpose: "login" }, operation, req: await sessionReq(customer),
    });
    const foreign = await authHandlers.requestOtp({
      errors, input: { phone, purpose: "login" }, operation, req: await sessionReq(customer),
    });

    await assert.rejects(changePassword(customer, codeProof(own.send?.code ?? "")), { code: "WRONG_PROOF" });
    await assert.rejects(confirmPhone(customer, phone, foreign.send?.code ?? ""), { code: "WRONG_CODE" });
    await assertUnchanged(customer);
  });

  test("the public sign-in refuses the codes of the account change and makes no customer from them", async () => {
    const customer = await customerWithPassword();
    const phone = uniquePhone();
    const identity = await authHandlers.requestIdentityCode({
      errors, input: { customerId: customer.id }, operation, req: await sessionReq(customer),
    });
    const change = await requestPhone(customer, phone, passwordProof());

    for (const { challengeToken, phone: to, send } of [identity, change]) {
      await assert.rejects(authHandlers.verifyOtp({
        errors, input: { challengeToken, code: send?.code ?? "", phone: to }, operation, req: await sessionReq(customer),
      }), { code: "UNAUTHORIZED" });
    }
    const { totalDocs } = await database.count({
      collection: "customers", overrideAccess: true, where: { phone: { equals: phone } },
    });

    assert.equal(totalDocs, 0);
    // The refused calls did not use up the code either.
    assert.equal((await confirmPhone(customer, phone, change.send?.code ?? "")).phone, phone);
  });

  test("an expired code is a wrong code", async () => {
    const customer = await customerWithPassword();
    const phone = uniquePhone();
    const identity = await identityCode(customer);
    const code = await newNumberCode(customer, phone);

    await letTimePass(customer, 6 * 60_000);
    await assert.rejects(changePassword(customer, codeProof(identity)), { code: "WRONG_PROOF" });
    await assert.rejects(confirmPhone(customer, phone, code), { code: "WRONG_CODE" });
    await assertUnchanged(customer);
  });

  test("a new code makes the one before it worthless", async () => {
    const customer = await customerWithPassword();
    const first = await identityCode(customer);

    await letTimePass(customer, 61_000);
    const second = await identityCode(customer);

    if (first !== second) await assert.rejects(changePassword(customer, codeProof(first)), { code: "WRONG_PROOF" });
    assert.deepEqual(await changePassword(customer, codeProof(second)), { sessionVersion: 2 });
  });

  test("the number of another customer is refused, but only after the proof", async () => {
    const [customer, other] = [await customerWithPassword(), await createFixtureCustomer(database)];

    await assert.rejects(requestPhone(customer, other.phone, passwordProof("not-the-password")), { code: "WRONG_PROOF" });
    await assert.rejects(requestPhone(customer, other.phone, passwordProof()), { code: "PHONE_IN_USE" });
    assert.deepEqual(await challengesOf(customer, "change-phone"), []);
    await assertUnchanged(customer);
  });

  test("a refused number does not use up the identity code", async () => {
    const [customer, other] = [await createFixtureCustomer(database), await createFixtureCustomer(database)];
    const proof = codeProof(await identityCode(customer));

    await assert.rejects(requestPhone(customer, other.phone, proof), { code: "PHONE_IN_USE" });
    assert.ok((await requestPhone(customer, uniquePhone(), proof)).send);
    await assert.rejects(requestPhone(customer, uniquePhone(), proof), { code: "WRONG_PROOF" });
  });

  test("a number that somebody took after the code was sent is refused", async () => {
    const customer = await customerWithPassword();
    const phone = uniquePhone();
    const code = await newNumberCode(customer, phone);

    await database.create({
      collection: "customers", context: { skipRevalidate: true }, data: { phone, sessionVersion: 1 }, overrideAccess: true,
    });
    await assert.rejects(confirmPhone(customer, phone, code), { code: "PHONE_IN_USE" });
    await assertUnchanged(customer);
  });

  test("two customers who confirm one number at the same moment: one gets it", async () => {
    const customers = [await customerWithPassword(), await customerWithPassword()];
    const phone = uniquePhone();
    const codes: string[] = [];

    for (const customer of customers) {
      codes.push(await newNumberCode(customer, phone));
      await letTimePass(customer, 61_000);
    }
    const results = await Promise.allSettled(
      customers.map((customer, index) => confirmPhone(customer, phone, codes[index] ?? "")),
    );
    const refused = results.flatMap((result) => (result.status === "rejected" ? [result.reason as { code: string }] : []));

    assert.deepEqual(refused.map(({ code }) => code), ["PHONE_IN_USE"]);
  });

  test("one identity code used twice at the same moment changes one thing", async () => {
    const customer = await createFixtureCustomer(database);
    const proof = codeProof(await identityCode(customer));
    const results = await Promise.allSettled([changePassword(customer, proof), changePassword(customer, proof)]);

    assert.equal(results.filter(({ status }) => status === "fulfilled").length, 1);
    assert.equal((await stored(customer)).sessionVersion, 2);
    assert.deepEqual(await notices(customer.phone), ["رمز"]);
  });

  test("the current number and an unusable number are bad requests", async () => {
    const customer = await customerWithPassword();

    await assert.rejects(requestPhone(customer, customer.phone, passwordProof()), { code: "BAD_REQUEST" });
    await assert.rejects(requestPhone(customer, "12345", passwordProof()), { code: "BAD_REQUEST" });
    await assert.rejects(confirmPhone(customer, "12345", "123456"), { code: "BAD_REQUEST" });
  });

  test("codes are limited per number and per customer", async () => {
    const customer = await customerWithPassword();

    await identityCode(customer);
    await assert.rejects(identityCode(customer), { code: "RATE_LIMITED" });

    // Another number each time, so only the limit of the customer can stop it.
    for (let index = 0; index < 5; index += 1) await newNumberCode(customer, uniquePhone());
    await assert.rejects(newNumberCode(customer, uniquePhone()), { code: "RATE_LIMITED" });
    await letTimePass(customer, 61 * 60_000);
    await newNumberCode(customer, uniquePhone());
  });

  test("a change makes the other open codes of the customer worthless", async () => {
    const customer = await customerWithPassword();
    const phone = uniquePhone();
    const code = await newNumberCode(customer, phone);

    await changePassword(customer, passwordProof());
    await assert.rejects(confirmPhone(customer, phone, code, 2), { code: "WRONG_CODE" });
    assert.equal((await stored(customer)).phone, customer.phone);
  });

  test("the message about the change goes out with SMS switched off and the daily limit reached", async () => {
    const customer = await customerWithPassword();
    const before = await database.findGlobal({ slug: "sms-settings", depth: 0, overrideAccess: true });

    await database.updateGlobal({
      slug: "sms-settings", data: { dailyLimitPerPhone: 1, enabled: false }, overrideAccess: true,
    });
    try {
      await database.create({
        collection: "sms-messages",
        data: {
          claims: 0, heldTries: 0, mode: "queued", receptor: normalizeIranMobile(customer.phone) ?? "", status: "sent",
          template: "order-placed", tries: 0,
        },
        overrideAccess: true,
      });
      await changePassword(customer, passwordProof());
    } finally {
      await database.updateGlobal({
        slug: "sms-settings",
        data: { dailyLimitPerPhone: before.dailyLimitPerPhone, enabled: before.enabled },
        overrideAccess: true,
      });
    }

    assert.deepEqual(await notices(customer.phone), ["رمز"]);
  });

  test("a session that ended, or none at all, changes nothing", async () => {
    const customer = await customerWithPassword();
    const anonymous = await sessionReq(customer);

    anonymous.headers = new Headers();
    await assert.rejects(changePassword(customer, passwordProof(), 2), { code: "UNAUTHORIZED" });
    await assert.rejects(authHandlers.changePassword({
      errors,
      input: { customerId: customer.id, newPassword: NEW_PASSWORD, proof: passwordProof() },
      operation,
      req: anonymous,
    }), { code: "FORBIDDEN" });
    await assertUnchanged(customer);
  });

  test("a reset token from before a change is worthless, and it is good once", async () => {
    const customer = await customerWithPassword();
    const reset = async () => {
      const { challengeToken, send } = await authHandlers.requestOtp({
        errors, input: { phone: customer.phone, purpose: "set-password" }, operation, req: await sessionReq(customer),
      });

      return authHandlers.verifyOtp({
        errors, input: { challengeToken, code: send?.code ?? "", phone: customer.phone }, operation, req: await sessionReq(customer),
      });
    };
    const { verificationToken } = await reset();
    const setPassword = async () => authHandlers.setPassword({
      errors, input: { password: randomUUID(), verificationToken }, operation, req: await sessionReq(customer),
    });

    await setPassword();
    await assert.rejects(setPassword(), { code: "UNAUTHORIZED" });
    assert.equal((await stored(customer)).sessionVersion, 2);
  });
}
