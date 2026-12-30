import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";

import type { PriceRange } from "./_price.util";

import { type CatalogPriceRangeInput, useCatalogPriceRange } from "./price-range.feature.client";

async function run(input: Partial<CatalogPriceRangeInput> = {}) {
  const changes: PriceRange[] = [];
  const page = await runFeature(() => useCatalogPriceRange({
    maximumAvailablePrice: 900_000,
    maximumPrice: null,
    minimumAvailablePrice: 100_000,
    minimumPrice: 300_000,
    onChange: (range) => void changes.push(range),
    ...input,
  }));

  return { changes, page };
}

test("a typed price is applied when the visitor leaves the field, in Persian digits too", async () => {
  const { changes, page } = await run();

  assert.equal(page.now.minimum.text, "300000");
  await page.act(({ maximum }) => maximum.setText("۵۰۰۰۰۰"));
  assert.equal(page.now.maximum.text, "۵۰۰۰۰۰");
  assert.deepEqual(changes, []);
  await page.act(({ maximum }) => maximum.apply());

  assert.deepEqual(changes, [{ max: 500_000, min: 300_000 }]);
  await page.close();
});

test("a price at or past the end of the range, no price and no number take that end off", async () => {
  const { changes, page } = await run({ maximumPrice: 500_000 });

  for (const text of ["100000", "", "ارزان"]) {
    await page.act(({ minimum }) => minimum.setText(text));
    await page.act(({ minimum }) => minimum.apply());
  }
  await page.act(({ maximum }) => maximum.setText("900000"));
  await page.act(({ maximum }) => maximum.apply());

  assert.deepEqual(changes, [
    { max: 500_000, min: null },
    { max: 500_000, min: null },
    { max: 500_000, min: null },
    { max: null, min: 300_000 },
  ]);
  await page.close();
});

test("leaving a field that nobody changed changes no filter", async () => {
  const { changes, page } = await run();

  await page.act(({ maximum, minimum }) => {
    minimum.apply();
    maximum.apply();
  });

  assert.deepEqual(changes, []);
  await page.close();
});

test("a slider at the end of its way sets no limit there", async () => {
  const { changes, page } = await run();

  assert.deepEqual(page.now.slider, { change: page.now.slider.change, step: 10_000, values: [300_000, 900_000] });
  assert.equal(page.now.minimum.limit, 100_000);
  assert.equal(page.now.maximum.limit, 900_000);
  await page.act(({ slider }) => slider.change(100_000, 700_000));
  await page.act(({ slider }) => slider.change(200_000, 900_000));

  assert.deepEqual(changes, [{ max: 700_000, min: null }, { max: null, min: 200_000 }]);
  await page.close();
});

test("a chosen price can be taken off, and a shop without prices offers no range", async () => {
  const { changes, page } = await run({ maximumAvailablePrice: undefined });

  assert.equal(page.now.isAvailable, false);
  assert.equal(page.now.isChosen, true);
  await page.act(({ reset }) => reset());

  assert.deepEqual(changes, [{ max: null, min: null }]);
  await page.close();
});
