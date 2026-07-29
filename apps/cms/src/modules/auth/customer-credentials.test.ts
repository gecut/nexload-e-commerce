import assert from "node:assert/strict";
import test from "node:test";

import {
  hashCustomerPassword,
  passwordAttemptState,
  verifyCustomerPassword,
} from "./customer-credentials";

test("customer passwords use a versioned non-reversible scrypt credential", async () => {
  const credential = await hashCustomerPassword("StrongPass123!");

  assert.match(credential, /^scrypt-v1\$/u);
  assert.doesNotMatch(credential, /StrongPass123!/u);
  assert.equal(
    await verifyCustomerPassword("StrongPass123!", credential),
    true,
  );
  assert.equal(await verifyCustomerPassword("incorrect", credential), false);
});

test("five failed password attempts lock the customer for fifteen minutes", () => {
  const now = new Date("2026-07-27T12:00:00.000Z");
  const state = passwordAttemptState(4, now);

  assert.equal(state.passwordFailedAttempts, 5);
  assert.equal(
    state.passwordLockUntil,
    "2026-07-27T12:15:00.000Z",
  );
});

test("successful password authentication clears lock state", () => {
  assert.deepEqual(passwordAttemptState(3, new Date(), true), {
    passwordFailedAttempts: 0,
    passwordLockUntil: null,
  });
});
