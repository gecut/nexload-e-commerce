import assert from "node:assert/strict";
import test from "node:test";

import { authDestination, passwordResetHref, signInHref } from "./_destination.util";

test("authDestination returns the profile page when nothing else applies", () => {
  assert.equal(
    authDestination({ requiresProfileCompletion: false, returnUrl: null }),
    "/profile",
  );
});

test("authDestination returns the return url for a complete profile", () => {
  assert.equal(
    authDestination({ requiresProfileCompletion: false, returnUrl: "/cart" }),
    "/cart",
  );
});

test("authDestination sends an incomplete profile to the completion page", () => {
  assert.equal(
    authDestination({ requiresProfileCompletion: true, returnUrl: null }),
    "/auth/complete-profile",
  );
});

test("authDestination keeps the encoded return url on the completion page", () => {
  assert.equal(
    authDestination({
      requiresProfileCompletion: true,
      returnUrl: "/shop?page=2",
    }),
    "/auth/complete-profile?return=%2Fshop%3Fpage%3D2",
  );
});

test("the ways between the sign-in and a forgotten password keep the encoded return url", () => {
  assert.equal(
    passwordResetHref("/shop?page=2"),
    "/auth/reset-password?return=%2Fshop%3Fpage%3D2",
  );
  assert.equal(passwordResetHref(null), "/auth/reset-password");
  assert.equal(signInHref("/shop?page=2"), "/auth?return=%2Fshop%3Fpage%3D2");
  assert.equal(signInHref(null), "/auth");
});
