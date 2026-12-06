import assert from "node:assert/strict";
import test from "node:test";

import { formatMoney } from "@/shared/lib";

import {
  priceSliderMaximumToman,
  priceSliderMinimumToman,
  priceSliderStepToman,
  priceSliderValues,
} from "./_price.util";

test("formats native toman values and derives exact bounds", () => {
  assert.equal(formatMoney(89_900), "۸۹٬۹۰۰ تومان");
  assert.equal(priceSliderMaximumToman(89_900), 90_000);
  assert.equal(priceSliderMinimumToman(12_500), 12_000);
});

test("derives dynamic step based on catalog maximum price", () => {
  assert.equal(priceSliderStepToman(89_900), 1_000);
  assert.equal(priceSliderStepToman(450_000), 10_000);
  assert.equal(priceSliderStepToman(2_500_000), 50_000);
});

test("keeps a URL price range visible when deriving slider bounds", () => {
  assert.deepEqual(
    priceSliderValues({
      minimumAvailablePrice: 125_000,
      maximumAvailablePrice: 899_000,
      maximumPrice: 900_000,
      minimumPrice: 500_000,
    }),
    [500_000, 900_000],
  );
});

test("uses the automatic minimum and maximum as slider bounds", () => {
  assert.deepEqual(
    priceSliderValues({
      minimumAvailablePrice: 600_000,
      maximumAvailablePrice: 899_000,
    }),
    [600_000, 900_000],
  );
});

test("calculates slider bounds covering all catalog product variants", () => {
  assert.equal(priceSliderMinimumToman(9_000), 9_000);
  assert.equal(priceSliderMinimumToman(9_000, 1_000_000), 0);
  assert.equal(priceSliderMaximumToman(1_000_000), 1_000_000);
  assert.deepEqual(
    priceSliderValues({
      minimumAvailablePrice: 9_000,
      maximumAvailablePrice: 1_000_000,
    }),
    [0, 1_000_000],
  );
  const step = priceSliderStepToman(1_000_000);
  assert.equal((1_000_000 - 0) % step, 0);
});
