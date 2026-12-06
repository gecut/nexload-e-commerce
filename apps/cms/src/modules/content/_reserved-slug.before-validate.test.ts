import assert from "node:assert/strict";
import test from "node:test";

import { legalPageKeys } from "@repo/schema/content/legal-pages";

import { isReservedPageSlug } from "./_reserved-slug.before-validate";

test("a static route slug is reserved", () => {
  assert.equal(isReservedPageSlug("terms",), true,);
});

test("every legal page key is reserved", () => {
  assert.deepEqual(legalPageKeys.map((key,) => isReservedPageSlug(key,),), [true, true, true,],);
});

test("a reserved slug matches regardless of case", () => {
  assert.equal(isReservedPageSlug("Shop",), true,);
});

test("a reserved slug matches after trimming spaces", () => {
  assert.equal(isReservedPageSlug(" profile ",), true,);
});

test("a free slug is not reserved", () => {
  assert.equal(isReservedPageSlug("our-story",), false,);
});
