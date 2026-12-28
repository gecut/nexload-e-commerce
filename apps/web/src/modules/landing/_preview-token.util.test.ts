import assert from "node:assert/strict";
import test from "node:test";

import { previewTokenFromSearch } from "./_preview-token.util";

test("the token of the address is read as it is", () => {
  assert.equal(previewTokenFromSearch({ token: "v1.abc" }), "v1.abc");
});

test("a missing, empty, repeated or oversized token never reaches the CMS", () => {
  assert.equal(previewTokenFromSearch({}), null);
  assert.equal(previewTokenFromSearch({ token: "" }), null);
  assert.equal(previewTokenFromSearch({ token: ["a", "b"] }), null);
  assert.equal(previewTokenFromSearch({ token: "a".repeat(1001) }), null);
});
