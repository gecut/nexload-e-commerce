import type { CreateCustomOrderInput, CustomOrderCatalog, CustomOrderPricingInput } from "@repo/contracts/custom-orders";

import { match } from "ts-pattern";

import { formatNumber } from "@/shared/lib";

export type { CustomOrderCatalog } from "@repo/contracts/custom-orders";

export const wizardStages = ["base", "matrix", "placements", "notes", "review"] as const;
export type WizardStage = (typeof wizardStages)[number];

export type WizardDraft = {
  modelId: number | null;
  fabricId: number | null;
  totalQuantity: number;
  colors: { code: string; sizes: Record<number, number> }[];
  placements: { code: string; methodId: number }[];
  notes: string;
};

export type ArtworkPick = { file: File; previewUrl: string | null };

export const emptyDraft: WizardDraft = {
  colors: [],
  fabricId: null,
  modelId: null,
  notes: "",
  placements: [],
  totalQuantity: 0,
};

const NOTES_MAX_LENGTH = 4_000;
const BYTES_PER_MB = 1024 * 1024;

function findModel(catalog: CustomOrderCatalog, modelId: number | null) {
  return modelId === null ? null : (catalog.models.find((m) => m.id === modelId) ?? null);
}

function findFabric(
  catalog: CustomOrderCatalog,
  model: CustomOrderCatalog["models"][number] | null,
  fabricId: number | null,
) {
  if (fabricId === null) return null;

  const fabric = catalog.fabrics.find((f) => f.id === fabricId) ?? null;

  if (!fabric) return null;
  if (model && !model.allowedFabricIds.includes(fabric.id)) return null;

  return fabric;
}

function baseErrors(draft: WizardDraft, catalog: CustomOrderCatalog): Record<string, string> {
  const errors: Record<string, string> = {};
  const model = findModel(catalog, draft.modelId);
  const fabric = findFabric(catalog, model, draft.fabricId);

  if (!model) errors.modelId = "یک مدل انتخاب کنید";
  if (!fabric) errors.fabricId = "یک پارچه انتخاب کنید";

  if (model) {
    if (!Number.isSafeInteger(draft.totalQuantity) || draft.totalQuantity < model.minimumOrderQuantity) {
      errors.totalQuantity = `حداقل ${formatNumber(model.minimumOrderQuantity)} عدد`;
    }
  } else if (!Number.isSafeInteger(draft.totalQuantity) || draft.totalQuantity < 1) {
    errors.totalQuantity = "تعداد کل را وارد کنید";
  }

  return errors;
}

function sumColorSizes(sizes: Record<number, number>): { invalid: boolean; total: number } {
  let total = 0;

  for (const qty of Object.values(sizes)) {
    if (!Number.isSafeInteger(qty) || qty < 0) return { invalid: true, total: 0 };
    total += qty;
  }

  return { invalid: false, total };
}

function matrixErrors(draft: WizardDraft, catalog: CustomOrderCatalog): Record<string, string> {
  const errors: Record<string, string> = {};
  const model = findModel(catalog, draft.modelId);
  const fabric = findFabric(catalog, model, draft.fabricId);

  if (model && (!Number.isSafeInteger(draft.totalQuantity) || draft.totalQuantity < model.minimumOrderQuantity)) {
    errors.totalQuantity = `حداقل ${formatNumber(model.minimumOrderQuantity)} عدد`;
  }

  if (draft.colors.length === 0) {
    errors.colors = "حداقل یک رنگ انتخاب کنید";

    return errors;
  }

  if (fabric) {
    const validCodes = new Set(fabric.colors.filter((c) => c.available).map((c) => c.code));

    if (draft.colors.some((c) => !validCodes.has(c.code))) {
      errors.colors = "رنگ انتخاب‌شده معتبر نیست";
    }
  }

  let matrixSum = 0;

  for (const color of draft.colors) {
    const row = sumColorSizes(color.sizes);

    if (row.invalid) {
      errors.matrix = "تعداد هر سایز باید عدد صحیح نامنفی باشد";

      return errors;
    }

    matrixSum += row.total;
  }

  if (matrixSum < draft.totalQuantity) {
    const remaining = draft.totalQuantity - matrixSum;

    errors.matrix = `جمع جدول باید ${formatNumber(draft.totalQuantity)} باشد؛ ${formatNumber(remaining)} عدد مانده`;
  } else if (matrixSum > draft.totalQuantity) {
    const excess = matrixSum - draft.totalQuantity;

    errors.matrix = `جمع جدول باید ${formatNumber(draft.totalQuantity)} باشد؛ ${formatNumber(excess)} عدد اضافه است`;
  }

  return errors;
}

function validateFilePick(
  pick: ArtworkPick | undefined,
  settings: CustomOrderCatalog["settings"],
): string | null {
  if (!pick) return "فایل طرح این جایگاه را انتخاب کنید";

  if (pick.file.size > settings.maxFileSizeMb * BYTES_PER_MB) {
    return `حجم فایل نباید بیشتر از ${formatNumber(settings.maxFileSizeMb)} مگابایت باشد`;
  }

  const ext = pick.file.name.split(".").pop()?.toLowerCase() ?? "";
  const normalizedExt = ext === "jpg" ? "jpeg" : ext;
  const allowed: readonly string[] = settings.allowedFileExtensions;

  if (!allowed.includes(normalizedExt)) return "فرمت فایل مجاز نیست";

  return null;
}

function placementErrors(
  draft: WizardDraft,
  catalog: CustomOrderCatalog,
  files: Record<string, ArtworkPick>,
): Record<string, string> {
  const errors: Record<string, string> = {};
  const model = findModel(catalog, draft.modelId);

  for (const placement of draft.placements) {
    const def = model?.placements.find((p) => p.code === placement.code);
    const methodValid = Boolean(
      def
      && def.allowedMethodIds.includes(placement.methodId)
      && catalog.decorationMethods.some((m) => m.id === placement.methodId),
    );

    if (!methodValid) {
      errors[`placement.${placement.code}.method`] = "روش چاپ یا گلدوزی را انتخاب کنید";
    }

    const fileError = validateFilePick(files[placement.code], catalog.settings);

    if (fileError) errors[`placement.${placement.code}.file`] = fileError;
  }

  return errors;
}

function notesErrors(draft: WizardDraft): Record<string, string> {
  if (draft.notes.trim().length > NOTES_MAX_LENGTH) {
    return { notes: `توضیحات نباید بیشتر از ${formatNumber(NOTES_MAX_LENGTH)} کاراکتر باشد` };
  }

  return {};
}

export function stageErrors(
  stage: WizardStage,
  draft: WizardDraft,
  catalog: CustomOrderCatalog,
  files: Record<string, ArtworkPick>,
): Record<string, string> {
  return match(stage)
    .with("base", () => baseErrors(draft, catalog))
    .with("matrix", () => matrixErrors(draft, catalog))
    .with("placements", () => placementErrors(draft, catalog, files))
    .with("notes", () => notesErrors(draft))
    .with("review", () => ({
      ...baseErrors(draft, catalog),
      ...matrixErrors(draft, catalog),
      ...placementErrors(draft, catalog, files),
      ...notesErrors(draft),
    }))
    .exhaustive();
}

export function firstInvalidStage(
  draft: WizardDraft,
  catalog: CustomOrderCatalog,
  files: Record<string, ArtworkPick>,
): WizardStage | null {
  for (const stage of wizardStages) {
    if (Object.keys(stageErrors(stage, draft, catalog, files)).length > 0) {
      return stage;
    }
  }

  return null;
}

export function toPricingInput(
  stage: WizardStage,
  draft: WizardDraft,
  catalog: CustomOrderCatalog,
): CustomOrderPricingInput | null {
  const model = findModel(catalog, draft.modelId);
  const fabric = findFabric(catalog, model, draft.fabricId);

  if (!model || !fabric) return null;

  const placementUnitPrices = draft.placements.flatMap((placement) => {
    const method = catalog.decorationMethods.find((m) => m.id === placement.methodId);

    return method ? [method.unitPrice] : [];
  });

  const colors = match(stage)
    .with("base", () => {
      if (!Number.isSafeInteger(draft.totalQuantity) || draft.totalQuantity < 1) return [];

      return [{ colorCode: fabric.colors[0]?.code ?? "default", quantity: draft.totalQuantity }];
    })
    .with("matrix", "placements", "notes", "review", () =>
      draft.colors
        .map((color) => ({ colorCode: color.code, quantity: sumColorSizes(color.sizes).total }))
        .filter((color) => color.quantity > 0))
    .exhaustive();

  if (colors.length === 0) return null;

  return {
    colors,
    config: {
      depositRateBasisPoints: catalog.settings.depositRateBasisPoints,
      fullBoltDiscountBasisPoints: catalog.settings.fullBoltDiscountBasisPoints,
      quantityTiers: catalog.settings.quantityTiers,
      tax: catalog.settings.tax,
    },
    fabric: { boltLengthCm: fabric.boltLengthCm, boltPrice: fabric.boltPrice },
    model: {
      consumptionCm: model.consumptionCm,
      laborPrice: model.laborPrice,
      minimumOrderQuantity: model.minimumOrderQuantity,
    },
    placementUnitPrices,
  };
}

export function toCreateInput(
  draft: WizardDraft,
  ctx: {
    idempotencyKey: string;
    addressId: number;
    shippingMethodId: number;
    expectedOrderTotal: number;
    expectedDepositAmount: number;
  },
): CreateCustomOrderInput {
  const trimmedNotes = draft.notes.trim();

  return {
    addressId: ctx.addressId,
    colors: draft.colors
      .map((color) => ({
        code: color.code,
        sizes: Object.entries(color.sizes)
          .map(([sizeId, quantity]) => ({ quantity, sizeId: Number(sizeId) }))
          .filter((s) => Number.isSafeInteger(s.sizeId) && s.sizeId > 0 && Number.isSafeInteger(s.quantity) && s.quantity > 0),
      }))
      .filter((color) => color.sizes.length > 0),
    expectedDepositAmount: ctx.expectedDepositAmount,
    expectedOrderTotal: ctx.expectedOrderTotal,
    fabricId: draft.fabricId ?? 0,
    idempotencyKey: ctx.idempotencyKey,
    modelId: draft.modelId ?? 0,
    notes: trimmedNotes === "" ? null : trimmedNotes,
    placements: draft.placements.map((p) => ({ code: p.code, methodId: p.methodId })),
    shippingMethodId: ctx.shippingMethodId,
  };
}
