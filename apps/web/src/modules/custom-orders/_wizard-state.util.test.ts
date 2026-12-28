import assert from "node:assert/strict";
import test from "node:test";

import {
  type ArtworkPick,
  type CustomOrderCatalog,
  emptyDraft,
  firstInvalidStage,
  stageErrors,
  toCreateInput,
  toPricingInput,
  type WizardDraft,
} from "./_wizard-state.util";

const catalogFixture: CustomOrderCatalog = {
  decorationMethods: [
    { id: 10, title: "گلدوزی", unitPrice: 80_000 },
    { id: 11, title: "چاپ سیلک", unitPrice: 50_000 },
  ],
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
      allowedSizeIds: [1, 2, 3],
      consumptionCm: 25,
      description: null,
      id: 1,
      image: { alt: "کلاه بیسبالی", height: 800, id: 1, url: "https://cdn.example.com/hat.jpg", width: 800 },
      laborPrice: 150_000,
      minimumOrderQuantity: 100,
      placements: [
        { allowedMethodIds: [10, 11], code: "front", title: "جلو" },
        { allowedMethodIds: [10], code: "back", title: "پشت" },
      ],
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
  shippingMethods: [
    {
      deliveryEstimate: "۲ تا ۴ روز کاری",
      description: null,
      freeAbove: null,
      id: 5,
      maximumOrderAmount: null,
      minimumItemCount: null,
      minimumOrderAmount: null,
      paymentMode: "prepaid",
      price: 120_000,
      provider: "post",
      provinces: [],
      title: "پست پیشتاز",
    },
  ],
  sizes: [
    { id: 1, title: "S" },
    { id: 2, title: "M" },
    { id: 3, title: "L" },
  ],
};

function makePick(name = "logo.png"): ArtworkPick {
  return {
    file: new File(["artwork"], name, { type: "image/png" }),
    previewUrl: null,
  };
}

test("stageErrors(base) validates minimumOrderQuantity and missing model", () => {
  const belowMin: WizardDraft = {
    ...emptyDraft,
    fabricId: 2,
    modelId: 1,
    totalQuantity: 50,
  };
  assert.deepEqual(stageErrors("base", belowMin, catalogFixture, {}), {
    totalQuantity: "حداقل ۱۰۰ عدد",
  });

  const noModel: WizardDraft = {
    ...emptyDraft,
    fabricId: 2,
    modelId: null,
    totalQuantity: 100,
  };
  assert.deepEqual(stageErrors("base", noModel, catalogFixture, {}), {
    modelId: "یک مدل انتخاب کنید",
  });
});

test("stageErrors(matrix) validates color selection and matrix sum", () => {
  const noColor: WizardDraft = {
    ...emptyDraft,
    fabricId: 2,
    modelId: 1,
    totalQuantity: 200,
  };
  const noColorErrors = stageErrors("matrix", noColor, catalogFixture, {});
  assert.ok(typeof noColorErrors.colors === "string" && noColorErrors.colors.length > 0);

  const partialMatrix: WizardDraft = {
    ...noColor,
    sizeIds: [1, 2],
    colors: [
      { code: "black", sizes: { 1: 100 } },
      { code: "white", sizes: { 2: 60 } },
    ],
  };
  assert.deepEqual(stageErrors("matrix", partialMatrix, catalogFixture, {}), {
    matrix: "جمع جدول باید ۲۰۰ باشد؛ ۴۰ عدد مانده",
  });
});

test("stageErrors(placements) requires file for active placements and allows zero placements", () => {
  const missingFile: WizardDraft = {
    ...emptyDraft,
    decoration: "custom",
    fabricId: 2,
    modelId: 1,
    placements: [{ code: "front", methodId: 10 }],
    totalQuantity: 100,
  };
  assert.deepEqual(stageErrors("placements", missingFile, catalogFixture, {}), {
    "placement.front.file": "فایل طرح این جایگاه را انتخاب کنید",
  });

  const zeroPlacements: WizardDraft = {
    ...emptyDraft,
    decoration: "none",
    fabricId: 2,
    modelId: 1,
    placements: [],
    totalQuantity: 100,
  };
  assert.deepEqual(stageErrors("placements", zeroPlacements, catalogFixture, {}), {});
});

test("stageErrors(placements) rejects notes longer than 4000 characters", () => {
  const longNotes: WizardDraft = {
    ...emptyDraft,
    fabricId: 2,
    modelId: 1,
    notes: "آ".repeat(4001),
    totalQuantity: 100,
  };
  const errors = stageErrors("placements", longNotes, catalogFixture, {});
  assert.ok(typeof errors.notes === "string" && errors.notes.length > 0);
});

test("long notes with a valid order send the visitor back to the artwork step", () => {
  const draft: WizardDraft = {
    ...emptyDraft,
    colors: [{ code: "black", sizes: { 1: 100 } }],
    fabricId: 2,
    modelId: 1,
    notes: "آ".repeat(4001),
    sizeIds: [1],
    totalQuantity: 100,
  };

  assert.equal(firstInvalidStage(draft, catalogFixture, {}), "placements");
});

test("toPricingInput returns one color for base and row sums for matrix", () => {
  const draft: WizardDraft = {
    colors: [
      { code: "black", sizes: { 1: 100, 2: 40 } },
      { code: "white", sizes: { 2: 60 } },
    ],
    decoration: "custom",
    fabricId: 2,
    modelId: 1,
    notes: "",
    placements: [{ code: "front", methodId: 10 }],
    sizeIds: [1, 2],
    totalQuantity: 200,
  };

  const baseInput = toPricingInput("base", draft, catalogFixture);
  assert.ok(baseInput);
  assert.deepEqual(baseInput.colors, [{ colorCode: "black", quantity: 200 }]);
  assert.deepEqual(baseInput.placementUnitPrices, [80_000]);

  const matrixInput = toPricingInput("matrix", draft, catalogFixture);
  assert.ok(matrixInput);
  assert.deepEqual(matrixInput.colors, [
    { colorCode: "black", quantity: 140 },
    { colorCode: "white", quantity: 60 },
  ]);
});

test("toPricingInput prices the total as one colour while the split is incomplete", () => {
  const draft: WizardDraft = {
    colors: [{ code: "white", sizes: { 1: 160 } }],
    decoration: "none",
    fabricId: 2,
    modelId: 1,
    notes: "",
    placements: [],
    sizeIds: [1],
    totalQuantity: 200,
  };

  const input = toPricingInput("matrix", draft, catalogFixture);
  assert.ok(input);
  assert.deepEqual(input.colors, [{ colorCode: "white", quantity: 200 }]);
});

test("toPricingInput prices the total when the split is over the total", () => {
  const draft: WizardDraft = {
    colors: [
      { code: "black", sizes: { 1: 80 } },
      { code: "white", sizes: { 2: 40 } },
    ],
    decoration: "none",
    fabricId: 2,
    modelId: 1,
    notes: "",
    placements: [],
    sizeIds: [1, 2],
    totalQuantity: 100,
  };

  const input = toPricingInput("review", draft, catalogFixture);
  assert.ok(input);
  assert.deepEqual(input.colors, [{ colorCode: "black", quantity: 100 }]);
});

test("firstInvalidStage and toCreateInput handle valid and invalid drafts", () => {
  const validDraft: WizardDraft = {
    colors: [{ code: "black", sizes: { 1: 60, 2: 40 } }],
    decoration: "custom",
    fabricId: 2,
    modelId: 1,
    notes: "توضیح تست",
    placements: [{ code: "front", methodId: 10 }],
    sizeIds: [1, 2],
    totalQuantity: 100,
  };
  const files = { front: makePick() };

  assert.equal(firstInvalidStage(validDraft, catalogFixture, files), null);
  assert.equal(firstInvalidStage(validDraft, catalogFixture, {}), "placements");

  const createInput = toCreateInput(validDraft, {
    addressId: 7,
    expectedDepositAmount: 9_000_000,
    expectedOrderTotal: 30_000_000,
    idempotencyKey: "11111111-1111-4111-8111-111111111111",
    shippingMethodId: 5,
  });

  assert.deepEqual(createInput, {
    addressId: 7,
    colors: [
      {
        code: "black",
        sizes: [
          { quantity: 60, sizeId: 1 },
          { quantity: 40, sizeId: 2 },
        ],
      },
    ],
    expectedDepositAmount: 9_000_000,
    expectedOrderTotal: 30_000_000,
    fabricId: 2,
    idempotencyKey: "11111111-1111-4111-8111-111111111111",
    modelId: 1,
    notes: "توضیح تست",
    placements: [{ code: "front", methodId: 10 }],
    shippingMethodId: 5,
  });
});

test("matrix needs a size", () => {
  const draft: WizardDraft = {
    ...emptyDraft,
    colors: [{ code: "black", sizes: {} }],
    fabricId: 2,
    modelId: 1,
    totalQuantity: 100,
  };

  assert.equal(stageErrors("matrix", draft, catalogFixture, {}).sizes, "حداقل یک سایز انتخاب کنید");
});

test("an over split names how many hats are over", () => {
  const draft: WizardDraft = {
    ...emptyDraft,
    colors: [{ code: "black", sizes: { 1: 100, 2: 80 } }, { code: "white", sizes: { 1: 0, 2: 0 } }],
    fabricId: 2,
    modelId: 1,
    sizeIds: [1, 2],
    totalQuantity: 150,
  };

  assert.deepEqual(stageErrors("matrix", draft, catalogFixture, {}), { matrix: "۳۰ عدد بیشتر از تعداد کل" });
});

test("the artwork step asks to choose with or without a design", () => {
  const draft: WizardDraft = { ...emptyDraft, fabricId: 2, modelId: 1, totalQuantity: 100 };

  assert.deepEqual(stageErrors("placements", draft, catalogFixture, {}), { decoration: "یکی را انتخاب کنید" });
  assert.deepEqual(stageErrors("placements", { ...draft, decoration: "none" }, catalogFixture, {}), {});
});

test("with a design, at least one placement is needed", () => {
  const draft: WizardDraft = { ...emptyDraft, decoration: "custom", fabricId: 2, modelId: 1, totalQuantity: 100 };

  assert.deepEqual(stageErrors("placements", draft, catalogFixture, {}), { decoration: "حداقل یک جایگاه را انتخاب کنید" });
});

test("a chosen colour with no hats is named, not silently dropped", () => {
  const draft: WizardDraft = {
    ...emptyDraft,
    colors: [{ code: "black", sizes: { 1: 150 } }, { code: "white", sizes: { 1: 0 } }],
    fabricId: 2,
    modelId: 1,
    sizeIds: [1],
    totalQuantity: 150,
  };

  assert.deepEqual(stageErrors("matrix", draft, catalogFixture, {}), { matrix: "برای رنگ سفید تعدادی ننوشته‌اید" });
});
