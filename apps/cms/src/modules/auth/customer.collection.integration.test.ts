import assert from "node:assert/strict";
import { randomInt } from "node:crypto";
import test from "node:test";

import { createFixtureCustomer } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";
import { restAsStaff } from "../../../test/rest";

const payload = await integrationPayload();

const uniquePhone = (): string => `+9893${String(randomInt(0, 100_000_000)).padStart(8, "0")}`;

/** What decides about the sign-in of a customer, as a dishonest colleague would send it. */
const forged = {
  passwordChangedAt: "2026-01-01T00:00:00.000Z",
  passwordFailedAttempts: 4,
  passwordHash: "scrypt-v1$forged$forged",
  passwordLockUntil: "2036-01-01T00:00:00.000Z",
  phoneVerifiedAt: "2026-01-01T00:00:00.000Z",
  sessionVersion: 7,
};

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const signInState = async (id: number) => {
    const customer = await payload.findByID({ collection: "customers", depth: 0, id, overrideAccess: true, });

    return {
      passwordChangedAt: customer.passwordChangedAt,
      passwordFailedAttempts: customer.passwordFailedAttempts,
      passwordHash: customer.passwordHash,
      passwordLockUntil: customer.passwordLockUntil,
      phone: customer.phone,
      phoneVerifiedAt: customer.phoneVerifiedAt,
      sessionVersion: customer.sessionVersion,
    };
  };

  for (const role of ["employee", "admin"] as const) {
    test(`an update by the ${role} over REST saves the name and changes nothing about the sign-in`, async () => {
      const customer = await createFixtureCustomer(payload);

      await payload.update({
        collection: "customers",
        data: { passwordFailedAttempts: 3, passwordHash: "own-hash", },
        id: customer.id,
        overrideAccess: true,
      });
      const before = await signInState(customer.id);
      const rest = await restAsStaff(payload, role);
      const { status } = await rest("PATCH", `customers/${customer.id}`, {
        ...forged, firstName: "نام تازه", phone: uniquePhone(),
      });

      assert.equal(status, 200);
      assert.equal((await payload.findByID({ collection: "customers", id: customer.id, })).firstName, "نام تازه");
      assert.deepEqual(await signInState(customer.id), before);
    });

    test(`a customer that the ${role} creates over REST starts without a password`, async () => {
      const phone = uniquePhone();
      const rest = await restAsStaff(payload, role);
      const { body, status } = await rest("POST", "customers", { ...forged, phone, });

      assert.equal(status, 201);
      assert.deepEqual(await signInState(Number(body.doc?.id)), {
        passwordChangedAt: null,
        passwordFailedAttempts: 0,
        passwordHash: null,
        passwordLockUntil: null,
        phone,
        phoneVerifiedAt: null,
        sessionVersion: 1,
      });
    });
  }
}
