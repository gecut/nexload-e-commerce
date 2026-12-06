import assert from "node:assert/strict";
import test from "node:test";

import { BRAND_NAME } from "./labels.constants";

test("BRAND_NAME is the pinned brand spelling with its zero-width non-joiner", () => {
  assert.equal(BRAND_NAME, "کلاهت‌باکس");
  assert.ok(BRAND_NAME.includes("‌"));
});
