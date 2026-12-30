import assert from "node:assert/strict";
import test from "node:test";

import { isPossibleSlug, safeDecodeSlug } from "./route-slug.util";

test("safeDecodeSlug decodes a percent-encoded Persian slug", () => {
  assert.equal(safeDecodeSlug("%DA%A9%D9%84%D8%A7%D9%87"), "کلاه");
});

test("safeDecodeSlug keeps a malformed slug instead of throwing", () => {
  assert.equal(safeDecodeSlug("100%-cotton"), "100%-cotton");
});

test("safeDecodeSlug keeps a space, so such an address finds nothing", () => {
  assert.equal(safeDecodeSlug("hat%20"), "hat ");
});

test("nothing has an empty slug, one with a space around it or the placeholder of the build", () => {
  for (const slug of ["", " ", "hat ", "\u00a0hat", "__build__"]) assert.equal(isPossibleSlug(slug), false, slug);
  assert.equal(isPossibleSlug("کلاه-نخی"), true);
});
