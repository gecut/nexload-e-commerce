import assert from "node:assert/strict";
import test from "node:test";

import {
  normalizeStaffLoginData,
  Staff,
  syncStaffPhoneIdentity,
} from "./staff.collection";

test("staff auth exposes Payload username as the phone input", () => {
  const phone = Staff.fields.find(
    (field) => "name" in field && field.name === "phone",
  );
  const username = Staff.fields.find(
    (field) => "name" in field && field.name === "username",
  );

  const usernameAdmin =
    username && "admin" in username
      ? (username.admin as Record<string, unknown> | undefined)
      : undefined;

  assert.equal(phone, undefined);
  assert.equal(
    username && "label" in username ? username.label : null,
    "شماره همراه",
  );
  assert.notEqual(usernameAdmin?.hidden, true);
});

test("staff auth normalizes the submitted phone into Payload username", () => {
  const result = syncStaffPhoneIdentity({
    data: { username: "۰۹۱۲۰۰۰۰۰۰۰" },
  });

  assert.equal(result?.username, "+989120000000");
});

test("staff login normalizes phone input before Payload queries username", () => {
  const result = normalizeStaffLoginData({
    password: "secret",
    username: "۰۹۱۲۰۰۰۰۰۰۰",
  });

  assert.equal(result.username, "+989120000000");
  assert.equal(result.password, "secret");
});
