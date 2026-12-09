import assert from "node:assert/strict";
import test from "node:test";

import { loadDraft, saveDraft } from "./_draft-storage.util";
import { type CustomOrderCatalog, emptyDraft, type WizardDraft } from "./_wizard-state.util";

const catalogFixture: CustomOrderCatalog = {
  decorationMethods: [{ id: 10, title: "گلدوزی", unitPrice: 80_000 }],
  fabrics: [
    {
      boltLengthCm: 4_000,
      boltPrice: 8_000_000,
      colors: [
        { available: true, code: "black", hex: "#111111", title: "مشکی" },
        { available: false, code: "navy", hex: "#001133", title: "سرمه‌ای" },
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
      image: { alt: "کلاه", height: 800, id: 1, url: "https://cdn.example.com/hat.jpg", width: 800 },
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
    quantityTiers: [],
    tax: { enabled: false, pricesIncludeTax: false, rateBasisPoints: 0 },
  },
  shippingMethods: [],
  sizes: [
    { id: 1, title: "S" },
    { id: 2, title: "M" },
  ],
};

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();

  return {
    clear() {
      store.clear();
    },
    getItem(key) {
      return store.get(key) ?? null;
    },
    key(index) {
      return [...store.keys()][index] ?? null;
    },
    get length() {
      return store.size;
    },
    removeItem(key) {
      store.delete(key);
    },
    setItem(key, value) {
      store.set(key, value);
    },
  };
}

test("saveDraft and loadDraft round-trip excludes files and flags droppedFiles when placements exist", () => {
  const storage = createMemoryStorage();
  const draft: WizardDraft = {
    colors: [{ code: "black", sizes: { 1: 60, 2: 40 } }],
    decoration: "custom",
    fabricId: 2,
    modelId: 1,
    notes: "توضیح",
    placements: [{ code: "front", methodId: 10 }],
    sizeIds: [1, 2],
    totalQuantity: 100,
  };

  saveDraft(storage, draft);

  const loaded = loadDraft(storage, catalogFixture);
  assert.deepEqual(loaded, { draft, droppedFiles: true });

  saveDraft(storage, { ...draft, placements: [] });
  const loadedWithoutPlacements = loadDraft(storage, catalogFixture);
  assert.deepEqual(loadedWithoutPlacements, {
    draft: { ...draft, placements: [] },
    droppedFiles: false,
  });
});

test("loadDraft returns null for stale modelId or corrupt JSON and strips stale child ids", () => {
  const storage = createMemoryStorage();

  storage.setItem("nexload.custom-order.draft.v1", "{corrupt-json");
  assert.equal(loadDraft(storage, catalogFixture), null);

  const staleModel: WizardDraft = {
    colors: [],
    decoration: "none",
    fabricId: 2,
    modelId: 999,
    notes: "",
    placements: [],
    sizeIds: [],
    totalQuantity: 100,
  };
  saveDraft(storage, staleModel);
  assert.equal(loadDraft(storage, catalogFixture), null);

  const staleChildren: WizardDraft = {
    colors: [
      { code: "black", sizes: { 1: 50, 99: 20 } },
      { code: "navy", sizes: { 1: 30 } },
    ],
    decoration: "custom",
    fabricId: 2,
    modelId: 1,
    notes: "",
    placements: [
      { code: "front", methodId: 10 },
      { code: "back", methodId: 10 },
    ],
    sizeIds: [1, 99],
    totalQuantity: 100,
  };
  saveDraft(storage, staleChildren);
  assert.deepEqual(loadDraft(storage, catalogFixture), {
    draft: {
      colors: [{ code: "black", sizes: { 1: 50 } }],
      decoration: "custom",
      fabricId: 2,
      modelId: 1,
      notes: "",
      placements: [{ code: "front", methodId: 10 }],
      sizeIds: [1],
      totalQuantity: 100,
    },
    droppedFiles: true,
  });
});

test("an older draft without sizeIds restores them from the sizes that hold hats, in the model's order", () => {
  const storage = createMemoryStorage();

  storage.setItem("nexload.custom-order.draft.v1", JSON.stringify({
    colors: [{ code: "black", sizes: { 2: 60, 1: 40 } }],
    fabricId: 2,
    modelId: 1,
    notes: "",
    placements: [],
    totalQuantity: 100,
  }));

  assert.deepEqual(loadDraft(storage, catalogFixture)?.draft.sizeIds, [1, 2]);
});

test("stored sizeIds come back in the model's order without sizes the model lost", () => {
  const storage = createMemoryStorage();

  storage.setItem("nexload.custom-order.draft.v1", JSON.stringify({
    colors: [{ code: "black", sizes: { 1: 100 } }],
    fabricId: 2,
    modelId: 1,
    notes: "",
    placements: [],
    sizeIds: [2, 9, 1],
    totalQuantity: 100,
  }));

  assert.deepEqual(loadDraft(storage, catalogFixture)?.draft.sizeIds, [1, 2]);
});

function storeOlderDraft(storage: Storage, placements: { code: string; methodId: number }[]) {
  storage.setItem("nexload.custom-order.draft.v1", JSON.stringify({
    colors: [{ code: "black", sizes: { 1: 100 } }],
    fabricId: 2,
    modelId: 1,
    notes: "",
    placements,
    totalQuantity: 100,
  }));
}

test("an older draft with placements restores as «با طرح شما», without as «بدون طرح»", () => {
  const storage = createMemoryStorage();

  storeOlderDraft(storage, [{ code: "front", methodId: 10 }]);
  assert.equal(loadDraft(storage, catalogFixture)?.draft.decoration, "custom");

  storeOlderDraft(storage, []);
  assert.equal(loadDraft(storage, catalogFixture)?.draft.decoration, "none");
});

test("a stored decoration choice is kept, an unanswered one too", () => {
  const storage = createMemoryStorage();

  saveDraft(storage, { ...emptyDraft, decoration: null, fabricId: 2, modelId: 1, totalQuantity: 100 });
  assert.equal(loadDraft(storage, catalogFixture)?.draft.decoration, null);

  saveDraft(storage, { ...emptyDraft, decoration: "custom", fabricId: 2, modelId: 1, totalQuantity: 100 });
  assert.equal(loadDraft(storage, catalogFixture)?.draft.decoration, "custom");
});
