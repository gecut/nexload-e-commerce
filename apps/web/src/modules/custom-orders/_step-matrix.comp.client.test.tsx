import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { withAutoLastCell } from "./_split.util";
import { CustomOrderStepMatrix } from "./_step-matrix.comp.client";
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

const twoByTwo: WizardDraft = withAutoLastCell({
  ...emptyDraft,
  colors: [
    { code: "black", sizes: { 1: 40, 2: 50 } },
    { code: "white", sizes: { 1: 20 } },
  ],
  fabricId: 2,
  modelId: 1,
  sizeIds: [1, 2],
  totalQuantity: 150,
});

function inputCount(html: string): number {
  return html.match(/<input/g)?.length ?? 0;
}

test("one colour and one size show a sentence and no quantity input", () => {
  const html = render(withAutoLastCell({
    ...emptyDraft,
    colors: [{ code: "black", sizes: {} }],
    fabricId: 2,
    modelId: 1,
    sizeIds: [2],
    totalQuantity: 150,
  }));

  assert.match(html, /۱۵۰ عدد مشکی، سایز M/);
  assert.equal(inputCount(html), 0);
});

test("the last cell is a value captioned «خودکار», not an input", () => {
  const html = render(twoByTwo);

  assert.equal(inputCount(html), 3);
  assert.match(html, /<output[^>]*>(?:(?!<\/output>).)*۴۰/s);
  assert.match(html, /خودکار/);
});

test("only chosen sizes become columns", () => {
  const html = render(withAutoLastCell({ ...twoByTwo, sizeIds: [2] }));

  assert.doesNotMatch(html, /سایز S<\/span>|<label[^>]*>سایز S/);
  assert.equal(inputCount(html), 1);
});

test("an over split shows «۳۰ عدد بیشتر از تعداد کل»", () => {
  const html = render(withAutoLastCell({
    ...twoByTwo,
    colors: [{ code: "black", sizes: { 1: 100, 2: 80 } }, { code: "white", sizes: { 1: 0 } }],
  }));

  assert.match(html, /۳۰ عدد بیشتر از تعداد کل/);
});

test("the total reads «۱۵۰ عدد» with «تغییر»", () => {
  const html = render(twoByTwo);

  assert.match(html, /تعداد کل[^<]*(<[^>]*>)*[^<]*۱۵۰ عدد/);
  assert.match(html, /<button[^>]*>(?:(?!<\/button>).)*تغییر/s);
});

test("a white swatch gets the light edge", () => {
  const html = render({ ...emptyDraft, colors: [{ code: "white", sizes: { 1: 100 } }], fabricId: 2, modelId: 1, sizeIds: [1], totalQuantity: 100 });

  assert.match(html, /swatch-light-edge/);
});

test("a colour 10 hats short of a full fabric is nudged; one far from it is not", () => {
  const near = render(withAutoLastCell({ ...emptyDraft, colors: [{ code: "black", sizes: {} }], fabricId: 2, modelId: 1, sizeIds: [1], totalQuantity: 150 }));

  assert.match(near, /با ۱۰ عدد دیگر از این رنگ، ۵٪ تخفیف پارچهٔ کامل/);
  assert.match(near, /افزودن ۱۰ عدد/);

  const far = render(withAutoLastCell({ ...emptyDraft, colors: [{ code: "black", sizes: {} }], fabricId: 2, modelId: 1, sizeIds: [1], totalQuantity: 100 }));

  assert.doesNotMatch(far, /پارچهٔ کامل/);

  const full = render(withAutoLastCell({ ...emptyDraft, colors: [{ code: "black", sizes: {} }], fabricId: 2, modelId: 1, sizeIds: [1], totalQuantity: 160 }));

  assert.match(full, /پارچهٔ کامل — ۵٪ تخفیف/);
});

test("the size chips offer the model's sizes", () => {
  const html = render(twoByTwo);

  assert.match(html, /aria-label="سایزها"/);
  assert.equal(html.match(/aria-pressed="true"/g)?.length, 4);
});

test("the auto cell keeps its value in its accessible name and does not announce on every key", () => {
  const html = render(twoByTwo);
  const output = html.match(/<output[^>]*>(?:(?!<\/output>).)*<\/output>/s)?.[0] ?? "";

  assert.doesNotMatch(output, /aria-label=/);
  assert.match(output, /aria-live="off"/);
  assert.match(output, /سفید — سایز M/);
});
