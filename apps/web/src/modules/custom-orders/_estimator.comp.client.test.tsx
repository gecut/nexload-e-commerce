import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { estimateFor } from "./_estimate.util";
import { CustomOrderEstimator } from "./_estimator.comp.client";
import { type CustomOrderCatalog, emptyDraft, type WizardDraft } from "./_wizard-state.util";

// The pricing fixture of Task 2 (packages/schema pricing.service.test.ts) as a catalog.
const catalog: CustomOrderCatalog = {
  decorationMethods: [{ id: 10, title: "گلدوزی", unitPrice: 80_000 }],
  fabrics: [
    {
      boltLengthCm: 4_000,
      boltPrice: 8_000_000,
      colors: [
        { available: true, code: "black", hex: "#111111", title: "مشکی" },
        { available: true, code: "white", hex: "#ffffff", title: "سفید" },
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
      placements: [{ allowedMethodIds: [10], code: "front", title: "جلو" }],
      slug: "baseball-cap",
      title: "کلاه بیسبالی",
    },
  ],
  settings: {
    allowedFileExtensions: ["png", "jpeg", "pdf", "ai", "svg", "eps"],
    depositRateBasisPoints: 3_000,
    depositTimeoutHours: 24,
    fullBoltDiscountBasisPoints: 500,
    maxFileSizeMb: 20,
    quantityTiers: [
      { discountBasisPoints: 1_000, minimumQuantity: 100 },
      { discountBasisPoints: 1_500, minimumQuantity: 500 },
    ],
    tax: { enabled: true, pricesIncludeTax: false, rateBasisPoints: 1_000 },
  },
  shippingMethods: [],
  sizes: [
    { id: 1, title: "S" },
    { id: 2, title: "M" },
  ],
};

const base: WizardDraft = { ...emptyDraft, fabricId: 2, modelId: 1, placements: [{ code: "front", methodId: 10 }] };

function render(stage: "base" | "matrix", draft: WizardDraft) {
  return renderToStaticMarkup(
    <CustomOrderEstimator
      depositRateBasisPoints={catalog.settings.depositRateBasisPoints}
      estimate={estimateFor(stage, draft, catalog, null)}
      onReachTier={() => {}}
      stage={stage}
    />,
  );
}

test("one colour of 320 hats shows the goods total, the order total, the deposit and the full-bolt row", () => {
  const html = render("matrix", { ...base, colors: [{ code: "black", sizes: { 1: 320 } }], totalQuantity: 320 });

  assert.match(html, /۷۶٬۶۰۸٬۰۰۰/);
  assert.match(html, /۸۴٬۲۶۸٬۸۰۰/);
  assert.match(html, /۲۵٬۲۸۰٬۶۴۰/);
  assert.match(html, /تخفیف پارچهٔ کامل — مشکی/);
  // The discount rows add up to the goods total: 89,600,000 − 8,960,000 − 4,032,000.
  assert.match(html, /۲۸۰٬۰۰۰/);
  assert.match(html, /تخفیف تعداد \(۱۰٪\)/);
  assert.match(html, /۸٬۹۶۰٬۰۰۰/);
  assert.match(html, /۴٬۰۳۲٬۰۰۰/);
  assert.match(html, /بیعانه \(۳۰٪\)/);
  assert.match(html, /با ۵۰۰ عدد،/);
});

test("50 hats ask for the minimum instead of a price", () => {
  const html = render("base", { ...base, totalQuantity: 50 });

  assert.match(html, /برای دیدن قیمت، حداقل ۱۰۰ عدد انتخاب کنید/);
  assert.doesNotMatch(html, /تخفیف پارچهٔ کامل/);
  assert.match(html, /برآورد برای یک رنگ؛ تقسیم رنگ‌ها ممکن است قیمت را تغییر دهد/);
});

test("an incomplete split names no colour on the full-bolt row", () => {
  // 320 hats fill two bolts as one colour, but only 10 are split, all of them white.
  const html = render("matrix", {
    ...base,
    colors: [
      { code: "white", sizes: { 1: 10 } },
      { code: "black", sizes: {} },
    ],
    totalQuantity: 320,
  });

  assert.match(html, /تخفیف پارچهٔ کامل/);
  assert.doesNotMatch(html, /تخفیف پارچهٔ کامل — سفید/);
});
