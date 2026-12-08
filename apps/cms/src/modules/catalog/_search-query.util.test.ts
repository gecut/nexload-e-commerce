import assert from "node:assert/strict";
import test from "node:test";

import { toSearchIndexText, toSearchKey } from "@nexload-sdk/persian/text";

import { searchFilters } from "./_search-query.util";

test("each word becomes one searchKey contains filter", () => {
  assert.deepEqual(searchFilters("کلاه نقابدار"), [
    { searchKey: { contains: toSearchKey("کلاه") } },
    { searchKey: { contains: toSearchKey("نقابدار") } },
  ]);
});

test("a ZWNJ splits into the same words toSearchKey stores", () => {
  assert.deepEqual(searchFilters("نقاب\u200cدار"), [
    { searchKey: { contains: "نقاب" } },
    { searchKey: { contains: "دار" } },
  ]);
});

test("an Arabic kaf gives the same filter as the Persian kaf", () => {
  assert.deepEqual(searchFilters("كلاه"), searchFilters("کلاه"));
});

test("blank or missing query gives no filter", () => {
  assert.deepEqual(searchFilters("   "), []);
  assert.deepEqual(searchFilters(""), []);
  assert.deepEqual(searchFilters(undefined), []);
});

test("at most 8 words are kept", () => {
  assert.equal(searchFilters("a b c d e f g h i j").length, 8);
});

test("LIKE wildcards are escaped with a single backslash", () => {
  assert.deepEqual(searchFilters("50%_off"), [{ searchKey: { contains: "50\\%\\_off" } }]);
});

test("\"نقابدار\" and \"نقاب‌دار\" both match a title stored from \"کلاه نقاب‌دار\"", () => {
  const stored = toSearchIndexText("کلاه نقاب\u200cدار");

  for (const query of ["نقابدار", "نقاب\u200cدار"]) {
    const filters = searchFilters(query);

    assert.ok(filters.length > 0);
    for (const filter of filters) {
      const token = (filter as { searchKey: { contains: string } }).searchKey.contains;

      assert.ok(stored.includes(token), `${token} not in ${stored}`);
    }
  }
});
