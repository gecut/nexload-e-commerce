import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { CustomOrderStepMatrix } from "./_step-matrix.comp.client";
import { addToColor, colorTotal } from "./_wizard-flow.util";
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
    quantityTiers: [],
    tax: { enabled: false, pricesIncludeTax: false, rateBasisPoints: 0 },
  },
  shippingMethods: [],
  sizes: [
    { id: 1, title: "S" },
    { id: 2, title: "M" },
  ],
};

function render(draft: WizardDraft) {
  return renderToStaticMarkup(<CustomOrderStepMatrix catalog={catalog} draft={draft} errors={{}} onChange={() => {}} />);
}

test("160 of 200 hats placed shows «باقی‌مانده: ۴۰» in the warning tone", () => {
  const html = render({
    ...emptyDraft,
    colors: [
      { code: "black", sizes: { 1: 100 } },
      { code: "white", sizes: { 2: 60 } },
    ],
    fabricId: 2,
    modelId: 1,
    totalQuantity: 200,
  });

  assert.match(html, /class="[^"]*tone-warning[^"]*">باقی‌مانده: ۴۰</);
  assert.doesNotMatch(html, /tone-success/);
  // Only available colours are offered.
  assert.doesNotMatch(html, /قرمز/);
});

test("a balanced matrix shows the remainder in the success tone", () => {
  const html = render({ ...emptyDraft, colors: [{ code: "black", sizes: { 1: 100 } }], fabricId: 2, modelId: 1, totalQuantity: 100 });

  assert.match(html, /class="[^"]*tone-success[^"]*">باقی‌مانده: ۰</);
});

test("«افزودن ۲۰ عدد» on a 140-of-160 colour raises that colour and the total by 20", () => {
  const draft: WizardDraft = {
    ...emptyDraft,
    colors: [
      { code: "black", sizes: { 1: 100, 2: 40 } },
      { code: "white", sizes: { 2: 60 } },
    ],
    fabricId: 2,
    modelId: 1,
    totalQuantity: 200,
  };

  assert.match(render(draft), /۱۴۰ از ۱۶۰ — ۲۰ عدد تا تخفیف طاقهٔ کامل/);
  assert.match(render(draft), /افزودن ۲۰ عدد/);

  const next = addToColor(draft, "black", 20, 1);

  assert.equal(colorTotal(next.colors[0]?.sizes ?? {}), 160);
  assert.deepEqual(next.colors[0]?.sizes, { 1: 120, 2: 40 });
  assert.deepEqual(next.colors[1], draft.colors[1]);
  assert.equal(next.totalQuantity, 220);
  assert.match(render(next), /۱ طاقهٔ کامل/);
});
