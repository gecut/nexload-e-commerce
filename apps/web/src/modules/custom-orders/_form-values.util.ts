import { parseQuantityInput } from "@/shared/lib";

import type { CustomOrderFormState } from "./_form.types";

import { customOrderColors, customOrderMaterials, customOrderPlacements } from "./studio.constants";

/**
 * Reads the quantity field with the stepper's whole-number rule. A cleared
 * field reads as zero so the customer can type a new number; any other text
 * that is not a non-negative whole number reads as `null` (keep the value).
 */
export function readCustomOrderQuantityField(text: string): number | null {
  if (text.trim() === "") return 0;

  return parseQuantityInput(text);
}

const materialIds: ReadonlySet<unknown> = new Set(customOrderMaterials);

export function isCustomOrderMaterial(value: unknown): value is CustomOrderFormState["material"] {
  return materialIds.has(value);
}

export function isCustomOrderColor(value: unknown): value is CustomOrderFormState["color"] {
  return customOrderColors.some((item) => item.id === value);
}

export function isCustomOrderPlacement(value: unknown): value is CustomOrderFormState["placement"] {
  return customOrderPlacements.some((item) => item.id === value);
}
