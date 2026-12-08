import assert from "node:assert/strict";
import test from "node:test";

import { highlightParts } from "./_highlight.util";

test("marks the matched span", () => {
  const parts = highlightParts("کلاه نقاب‌دار", "نقابدار");

  assert.equal(parts.filter((part) => part.match).length, 1);
  assert.equal(parts.find((part) => part.match)?.text, "نقاب‌دار");
});

test("matches across ك/ي variants", () => {
  assert.equal(highlightParts("کلاه", "كلاه").find((part) => part.match)?.text, "کلاه");
});

test("parts join back to the title", () => {
  for (const [title, query] of [["کلاه نقاب‌دار", "نقابدار"], ["abc DEF", "de"], ["کلاه", "xyz"]] as const) {
    assert.equal(highlightParts(title, query).map((part) => part.text).join(""), title);
  }
});

test("no query gives one unmatched part", () => {
  assert.deepEqual(highlightParts("کلاه", ""), [{ match: false, text: "کلاه" }]);
  assert.deepEqual(highlightParts("کلاه", "  "), [{ match: false, text: "کلاه" }]);
});

test("a match does not span a word gap", () => {
  assert.equal(highlightParts("کلا هنر", "کلاهن").some((part) => part.match), false);
});

test("astral characters before the match do not shift it", () => {
  for (const [title, query, expected] of [["😀کلاه", "کلاه", "کلاه"], ["😀😀ab", "ab", "ab"]] as const) {
    const parts = highlightParts(title, query);

    assert.deepEqual(parts.filter((part) => part.match).map((part) => part.text), [expected]);
    assert.equal(parts.map((part) => part.text).join(""), title);
  }
});
