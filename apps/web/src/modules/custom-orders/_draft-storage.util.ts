import { z } from "zod";

import type { CustomOrderCatalog, WizardDraft } from "./_wizard-state.util";

const DRAFT_STORAGE_KEY = "nexload.custom-order.draft.v1";

const wizardDraftSchema = z.object({
  colors: z.array(z.object({
    code: z.string().min(1),
    sizes: z.record(z.string(), z.number().int().nonnegative()),
  })),
  // Drafts saved before the with-or-without-design choice have no field; it is derived on load.
  decoration: z.enum(["custom", "none"]).nullable().optional(),
  fabricId: z.number().int().positive().nullable(),
  modelId: z.number().int().positive().nullable(),
  notes: z.string(),
  placements: z.array(z.object({
    code: z.string().min(1),
    methodId: z.number().int().positive(),
  })),
  // Drafts saved before sizes were chosen on their own have no list; it is derived on load.
  sizeIds: z.array(z.number().int().positive()).optional(),
  totalQuantity: z.number().int().nonnegative(),
});

function parseJsonSafe(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

function toNumericId(id: string | number | null | undefined): number | null {
  if (id === null || id === undefined) return null;

  const num = typeof id === "number" ? id : Number(id);

  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

export function saveDraft(storage: Storage, draft: WizardDraft): void {
  const payload: WizardDraft = {
    colors: draft.colors,
    decoration: draft.decoration,
    fabricId: draft.fabricId,
    modelId: draft.modelId,
    notes: draft.notes,
    placements: draft.placements,
    sizeIds: draft.sizeIds,
    totalQuantity: draft.totalQuantity,
  };

  storage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));
}

/** Forgets the stored draft once the order is placed. */
export function clearDraft(storage: Storage): void {
  storage.removeItem(DRAFT_STORAGE_KEY);
}

export function loadDraft(
  storage: Storage,
  catalog: CustomOrderCatalog,
): { draft: WizardDraft; droppedFiles: boolean } | null {
  const raw = storage.getItem(DRAFT_STORAGE_KEY);

  if (!raw) return null;

  const parsed = wizardDraftSchema.safeParse(parseJsonSafe(raw));

  if (!parsed.success) return null;

  const data = parsed.data;
  const model = data.modelId === null
    ? null
    : (catalog.models.find((m) => toNumericId(m.id) === data.modelId) ?? null);

  if (data.modelId !== null && !model) return null;

  const fabric = model && data.fabricId !== null
    ? (catalog.fabrics.find((f) => toNumericId(f.id) === data.fabricId && model.allowedFabricIds.some((id) => toNumericId(id) === toNumericId(f.id))) ?? null)
    : null;

  const availableColors = new Set(fabric?.colors.filter((c) => c.available).map((c) => c.code) ?? []);
  const allowedSizes = new Set(model?.allowedSizeIds.map(toNumericId).filter((id): id is number => id !== null) ?? []);

  const colors = fabric
    ? data.colors
      .filter((c) => availableColors.has(c.code))
      .map((c) => {
        const sizes: Record<number, number> = {};

        for (const [key, qty] of Object.entries(c.sizes)) {
          const sizeId = Number(key);

          if (Number.isSafeInteger(sizeId) && allowedSizes.has(sizeId) && qty > 0) {
            sizes[sizeId] = qty;
          }
        }

        return { code: c.code, sizes };
      })
    : [];

  const modelSizeIds = model?.allowedSizeIds.map(toNumericId).filter((id): id is number => id !== null) ?? [];
  const wanted = new Set(data.sizeIds ?? colors.flatMap((c) => Object.keys(c.sizes).map(Number)));
  const sizeIds = modelSizeIds.filter((id) => wanted.has(id));

  const validMethods = new Set(catalog.decorationMethods.map((m) => toNumericId(m.id)).filter((id): id is number => id !== null));
  const placements = model
    ? data.placements.filter((p) => {
      const def = model.placements.find((mp) => mp.code === p.code);

      return Boolean(def && def.allowedMethodIds.some((id) => toNumericId(id) === p.methodId) && validMethods.has(p.methodId));
    })
    : [];

  return {
    draft: {
      colors,
      decoration: data.decoration === undefined ? (placements.length > 0 ? "custom" : "none") : data.decoration,
      fabricId: toNumericId(fabric?.id),
      modelId: toNumericId(model?.id),
      notes: data.notes,
      placements,
      sizeIds,
      totalQuantity: data.totalQuantity,
    },
    droppedFiles: placements.length > 0,
  };
}
