import assert from "node:assert/strict";
import test from "node:test";

import { toSearchIndexText, toSearchKey } from "@nexload-sdk/persian/text";

import { searchKeyPatterns } from "./_search-query.util";

test("each word becomes one pattern for a part of the searchKey", () => {
  assert.deepEqual(searchKeyPatterns("کلاه نقابدار"), [`%${toSearchKey("کلاه")}%`, `%${toSearchKey("نقابدار")}%`]);
});

test("a ZWNJ splits into the same words toSearchKey stores", () => {
  assert.deepEqual(searchKeyPatterns("نقاب\u200cدار"), ["%نقاب%", "%دار%"]);
});

test("an Arabic kaf gives the same pattern as the Persian kaf", () => {
  assert.deepEqual(searchKeyPatterns("كلاه"), searchKeyPatterns("کلاه"));
});

test("blank or missing query gives no pattern", () => {
  assert.deepEqual(searchKeyPatterns("   "), []);
  assert.deepEqual(searchKeyPatterns(""), []);
  assert.deepEqual(searchKeyPatterns(undefined), []);
});

test("at most 8 words are kept", () => {
  assert.equal(searchKeyPatterns("a b c d e f g h i j").length, 8);
});

test("LIKE wildcards are escaped with a single backslash", () => {
  assert.deepEqual(searchKeyPatterns("50%_off"), ["%50\\%\\_off%"]);
});

test("\"نقابدار\" and \"نقاب‌دار\" both match a title stored from \"کلاه نقاب‌دار\"", () => {
  const stored = toSearchIndexText("کلاه نقاب\u200cدار");

  for (const query of ["نقابدار", "نقاب\u200cدار"]) {
    const patterns = searchKeyPatterns(query);

    assert.ok(patterns.length > 0);
    for (const pattern of patterns) assert.ok(stored.includes(pattern.slice(1, -1)), `${pattern} not in ${stored}`);
  }
});
