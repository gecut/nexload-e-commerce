import assert from "node:assert/strict";
import test from "node:test";

import { isCustomerProfileComplete } from "./customer-profile.util";

test("requires both customer name fields for a complete profile", () => {
  assert.equal(isCustomerProfileComplete({}), false);
  assert.equal(isCustomerProfileComplete({ firstName: "آوا" }), false);
  assert.equal(isCustomerProfileComplete({ lastName: "محمدی" }), false);
  assert.equal(
    isCustomerProfileComplete({ firstName: "آوا", lastName: "محمدی" }),
    true,
  );
});

test("does not treat whitespace-only names as a complete profile", () => {
  assert.equal(
    isCustomerProfileComplete({ firstName: "آوا", lastName: "  " }),
    false,
  );
});
