import assert from "node:assert/strict";
import test from "node:test";

import { loginRedirect, withAuthReturn } from "./login-redirect.util";

test("withAuthReturn adds the encoded local return path to an auth page", () => {
  assert.equal(withAuthReturn("/auth/complete-profile", "/profile/orders?page=2"), "/auth/complete-profile?return=%2Fprofile%2Forders%3Fpage%3D2");
  assert.equal(withAuthReturn("/auth", "/checkout"), "/auth?return=%2Fcheckout");
});

test("withAuthReturn replaces a foreign return path with /", () => {
  assert.equal(withAuthReturn("/auth/complete-profile", "https://evil.example"), "/auth/complete-profile?return=%2F");
});

test("loginRedirect to the checkout is the login page that returns to the checkout", () => {
  assert.equal(loginRedirect("/checkout"), "/auth?return=%2Fcheckout");
});
