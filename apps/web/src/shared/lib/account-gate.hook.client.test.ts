import assert from "node:assert/strict";
import test from "node:test";

import { accountGateFallbackHref } from "./account-gate.hook.client";
import { loginRedirect } from "./login-redirect.util";

test("the gate's password fallback returns to the page and its query", () => {
  assert.equal(accountGateFallbackHref("/shop?tag=a"), loginRedirect("/shop?tag=a"));
});
