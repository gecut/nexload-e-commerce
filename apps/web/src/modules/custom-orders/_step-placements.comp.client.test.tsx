import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { CustomOrderStepPlacements } from "./_step-placements.comp.client";
import { type CustomOrderCatalog, emptyDraft, type WizardDraft } from "./_wizard-state.util";

const catalog: CustomOrderCatalog = {
  decorationMethods: [{ id: 10, title: "گلدوزی", unitPrice: 80_000 }],
  fabrics: [],
  models: [
    {
      allowedFabricIds: [2],
      allowedSizeIds: [1],
      consumptionCm: 25,
      description: null,
      id: 1,
      image: { alt: "کلاه", height: 800, id: 1, url: "https://cdn.example.com/hat.jpg", width: 800 },
      laborPrice: 150_000,
      minimumOrderQuantity: 100,
      placements: [{ allowedMethodIds: [10], code: "front", title: "جلوی کلاه" }],
      slug: "cap",
      title: "کلاه",
    },
  ],
  settings: {
    allowedFileExtensions: ["png"],
    depositRateBasisPoints: 3_000,
    depositTimeoutHours: 24,
    fullBoltDiscountBasisPoints: 0,
    maxFileSizeMb: 20,
    quantityTiers: [],
    tax: { enabled: false, pricesIncludeTax: false, rateBasisPoints: 0 },
  },
  shippingMethods: [],
  sizes: [{ id: 1, title: "S" }],
};

function render(partial: Partial<WizardDraft>) {
  const draft: WizardDraft = { ...emptyDraft, fabricId: 2, modelId: 1, totalQuantity: 100, ...partial };

  return renderToStaticMarkup(
    <CustomOrderStepPlacements
      catalog={catalog}
      draft={draft}
      errors={{}}
      files={{}}
      filesDropped={false}
      onChange={() => {}}
      onRemoveFile={() => {}}
      onSelectFile={() => {}}
      rejections={{}}
    />,
  );
}

test("the step offers «بدون طرح» and «با طرح شما» and hides the placements until a design is wanted", () => {
  const unanswered = render({ decoration: null });

  assert.match(unanswered, /بدون طرح/);
  assert.match(unanswered, /با طرح شما/);
  assert.doesNotMatch(unanswered, /جلوی کلاه/);
  assert.doesNotMatch(render({ decoration: "none" }), /جلوی کلاه/);
  assert.match(render({ decoration: "custom" }), /جلوی کلاه/);
});

test("notes are a «+ افزودن توضیح برای کارگاه» button when empty", () => {
  const html = render({ decoration: "none" });

  assert.match(html, /<button[^>]*>(?:(?!<\/button>).)*افزودن توضیح/s);
  assert.doesNotMatch(html, /<textarea/);
});

test("notes open by themselves when the draft has notes", () => {
  const html = render({ decoration: "none", notes: "رنگ نخ طلایی" });

  assert.match(html, /<textarea[^>]*>رنگ نخ طلایی/);
  assert.doesNotMatch(html, /افزودن توضیح/);
});
