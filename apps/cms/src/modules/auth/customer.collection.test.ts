import assert from "node:assert/strict";
import test from "node:test";

import { Customers } from "./customer.collection";

test("customers use one canonical phone without Payload auth fields", () => {
  const phone = Customers.fields.find(
    (field) => "name" in field && field.name === "phone",
  );
  const username = Customers.fields.find(
    (field) => "name" in field && field.name === "username",
  );

  const phoneAdmin =
    phone && "admin" in phone
      ? (phone.admin as Record<string, unknown> | undefined)
      : undefined;

  assert.notEqual(phoneAdmin?.hidden, true);
  assert.equal(username, undefined);
  assert.equal(Customers.auth, undefined);
});

test("customer credential state is hidden and cannot be read", () => {
  for (const name of [
    "passwordHash",
    "passwordFailedAttempts",
    "passwordLockUntil",
    "passwordChangedAt",
  ]) {
    const field = Customers.fields.find(
      (candidate) => "name" in candidate && candidate.name === name,
    );
    assert.ok(field && "admin" in field);
    assert.equal(
      (field.admin as Record<string, unknown> | undefined)?.hidden,
      true,
    );
    assert.equal(
      "access" in field ? field.access?.read?.({} as never) : null,
      false,
    );
  }
});
