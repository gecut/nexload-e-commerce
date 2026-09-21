import assert from "node:assert/strict";
import test from "node:test";

import {
  formatTomanFromRials,
  priceSliderMaximumToman,
  priceSliderValues,
} from "./_catalog-price";

test("converts stored rial values into compact toman filter values", () => {
  assert.equal(formatTomanFromRials(899_000), "۸۹٬۹۰۰ تومان");
  assert.equal(priceSliderMaximumToman(899_000), 100_000);
});

test("keeps a URL price range visible when deriving slider bounds", () => {
  assert.deepEqual(
    priceSliderValues({
      maximumAvailablePrice: 899_000,
      maximumPrice: 900_000,
      minimumPrice: 500_000,
    }),
    [50_000, 90_000],
  );
});
