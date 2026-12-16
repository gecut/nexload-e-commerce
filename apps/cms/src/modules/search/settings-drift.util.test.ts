import assert from "node:assert/strict";
import test from "node:test";

import { PRODUCT_INDEX_SETTINGS } from "./product-index.constants";
import { settingsDiffer } from "./settings-drift.util";

test("equal settings do not drift, even with extra server defaults", () => {
  const actual = {
    ...PRODUCT_INDEX_SETTINGS,
    typoTolerance: { ...PRODUCT_INDEX_SETTINGS.typoTolerance, disableOnWords: [], enabled: true, },
  };

  assert.equal(settingsDiffer(actual, PRODUCT_INDEX_SETTINGS), false);
});

test("a different typoTolerance counts as drift", () => {
  const actual = { ...PRODUCT_INDEX_SETTINGS, typoTolerance: { minWordSizeForTypos: { oneTypo: 5, twoTypos: 9, }, }, };

  assert.equal(settingsDiffer(actual, PRODUCT_INDEX_SETTINGS), true);
  assert.equal(settingsDiffer({ ...PRODUCT_INDEX_SETTINGS, typoTolerance: undefined, }, PRODUCT_INDEX_SETTINGS), true);
});
