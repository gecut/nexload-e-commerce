import assert from "node:assert/strict";
import test from "node:test";

import { safeDecodeSlug } from "./route-slug.util";

test("safeDecodeSlug decodes a percent-encoded Persian slug", () => {
  assert.equal(safeDecodeSlug("%DA%A9%D9%84%D8%A7%D9%87"), "کلاه");
});

test("safeDecodeSlug keeps a malformed slug instead of throwing", () => {
  assert.equal(safeDecodeSlug("100%-cotton "), "100%-cotton");
});
