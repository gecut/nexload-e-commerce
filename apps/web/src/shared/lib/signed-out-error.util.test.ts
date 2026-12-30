import assert from "node:assert/strict";
import test from "node:test";

import { ORPCError } from "@orpc/client";

import { isSignedOutError } from "./signed-out-error.util";

test("only the answer that nobody is signed in says so", () => {
  assert.equal(isSignedOutError(new ORPCError("UNAUTHORIZED")), true);
  assert.equal(isSignedOutError(new ORPCError("NOT_FOUND")), false);
  assert.equal(isSignedOutError(new TypeError("fetch failed")), false);
});
