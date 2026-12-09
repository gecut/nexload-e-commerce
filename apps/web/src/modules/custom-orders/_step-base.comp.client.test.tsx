import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import type { Estimate } from "./_estimate.util";

import { CustomOrderStepBase } from "./_step-base.comp.client";
import { type CustomOrderCatalog, emptyDraft, type WizardDraft } from "./_wizard-state.util";

// One model (25 cm a hat) on one fabric (4,000 cm a bolt): 160 hats fill a bolt.
const catalog: CustomOrderCatalog = {
  decorationMethods: [],
  fabrics: [
    {
      boltLengthCm: 4_000,
      boltPrice: 8_000_000,
      colors: [
        { available: true, code: "black", hex: "#111111", title: "مشکی" },
        { available: true, code: "white", hex: "#ffffff", title: "سفید" },
        { available: false, code: "red", hex: "#aa0000", title: "قرمز" },
      ],
      id: 2,
      title: "کتان ضخیم",
    },
  ],
  models: [
    {
      allowedFabricIds: [2],
      allowedSizeIds: [1, 2],
      consumptionCm: 25,
      description: null,
      id: 1,
      image: { alt: "کلاه بیسبالی", height: 800, id: 1, url: "https://cdn.example.com/hat.jpg", width: 800 },
      laborPrice: 150_000,
      minimumOrderQuantity: 100,
      placements: [],
      slug: "baseball-cap",
      title: "کلاه بیسبالی",
    },
  ],
  settings: {
    allowedFileExtensions: ["png"],
    depositRateBasisPoints: 3_000,
    depositTimeoutHours: 24,
    fullBoltDiscountBasisPoints: 500,
    maxFileSizeMb: 20,
    quantityTiers: [
      { discountBasisPoints: 500, minimumQuantity: 200 },
      { discountBasisPoints: 1_000, minimumQuantity: 500 },
    ],
    tax: { enabled: false, pricesIncludeTax: false, rateBasisPoints: 0 },
  },
  shippingMethods: [],
  sizes: [
    { id: 1, title: "S" },
    { id: 2, title: "M" },
  ],
};

const unpriced: Estimate = { kind: "unpriced", minimumOrderQuantity: 100 };

function render(draft: WizardDraft) {
  return renderToStaticMarkup(
    <CustomOrderStepBase catalog={catalog} draft={draft} errors={{}} estimate={unpriced} onChange={() => {}} />,
  );
}

test("step 1 offers the minimum and each tier as a quantity chip", () => {
  const html = render({ ...emptyDraft, fabricId: 2, modelId: 1 });

  assert.match(html, /۱۰۰ عدد/);
  assert.match(html, /۲۰۰ عدد/);
  assert.match(html, /۵٪ تخفیف/);
  assert.match(html, /۵۰۰ عدد/);
  assert.match(html, /۱۰٪ تخفیف/);
});

test("the chip that matches the total is pressed and the total shows Persian digits", () => {
  const html = render({ ...emptyDraft, fabricId: 2, modelId: 1, totalQuantity: 200 });

  assert.match(html, /aria-pressed="true"[^>]*>(?:(?!<\/button>).)*۲۰۰ عدد/s);
  assert.match(html, /value="۲۰۰"/);
});

test("no quantity chips before a model is chosen", () => {
  assert.doesNotMatch(render(emptyDraft), /aria-pressed/);
});

test("no quantity chips when no tier lies above the minimum", () => {
  const noTiers = { ...catalog, settings: { ...catalog.settings, quantityTiers: [] } };
  const html = renderToStaticMarkup(
    <CustomOrderStepBase catalog={noTiers} draft={{ ...emptyDraft, fabricId: 2, modelId: 1 }} errors={{}} estimate={unpriced} onChange={() => {}} />,
  );

  assert.doesNotMatch(html, /aria-pressed/);
});
