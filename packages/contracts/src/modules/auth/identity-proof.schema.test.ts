import assert from "node:assert/strict";
import test from "node:test";

import { identityProofSchema } from "./identity-proof.schema";

const accepts = (proof: unknown) => identityProofSchema.safeParse(proof).success;

test("a proof is the current password or a code of six digits", () => {
  assert.equal(accepts({ kind: "password", password: "a-long-password", }), true);
  assert.equal(accepts({ code: "123456", kind: "code", }), true);
  assert.equal(accepts({ code: "12345", kind: "code", }), false);
});

test("a proof without its own value is refused", () => {
  assert.equal(accepts({ code: "123456", kind: "password", }), false);
  assert.equal(accepts({ kind: "code", password: "a-long-password", }), false);
  assert.equal(accepts({}), false);
});
