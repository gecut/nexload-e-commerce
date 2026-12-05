import { parseQuantityInput } from "@/shared/lib/parse-quantity-input";

import type { FormState } from "./_types";

import { colors, materials, placements } from "./custom-order-data";

/**
 * Reads the quantity field with the stepper's whole-number rule. A cleared
 * field reads as zero so the customer can type a new number; any other text
 * that is not a non-negative whole number reads as `null` (keep the value).
 */
export function readQuantityField(text: string): number | null {
  if (text.trim() === "") return 0;

  return parseQuantityInput(text);
}

const materialIds: ReadonlySet<unknown> = new Set(materials);

export function isMaterial(value: unknown): value is FormState["material"] {
  return materialIds.has(value);
}

export function isColor(value: unknown): value is FormState["color"] {
  return colors.some((item) => item.id === value);
}

export function isPlacement(value: unknown): value is FormState["placement"] {
  return placements.some((item) => item.id === value);
}
