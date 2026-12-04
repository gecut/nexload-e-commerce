import type { skippedCartItemSchema } from "@repo/contracts/cms";
import type { z } from "zod";

export type MergeLine = { itemId: number; quantity: number; variantId: number };
export type MergeVariant = { active: boolean; productPublished: boolean; stockQuantity: number; title: string; variantId: number };
export type SkippedCartItem = z.infer<typeof skippedCartItemSchema>;
export type MergePlan = {
  /** Guest lines that are dropped or folded into a customer line. */
  deleteItemIds: number[];
  /** Guest lines that move to the customer cart. */
  moveItemIds: number[];
  setQuantities: Array<{ itemId: number; quantity: number }>;
  skipped: SkippedCartItem[];
};

/** Label for a dropped line whose variant row no longer exists. */
export const DELETED_PRODUCT_TITLE = "محصول حذف‌شده";

type DropReason = Exclude<SkippedCartItem["reason"], "quantity-reduced">;

function dropReason(variant: MergeVariant | undefined): DropReason | null {
  if (!variant || !variant.active) return "inactive";
  if (!variant.productPublished) return "unpublished";
  if (variant.stockQuantity <= 0) return "out-of-stock";

  return null;
}

/** The number of skipped lines per reason, for the merge log. It carries no titles. */
export function countSkippedByReason(skipped: readonly SkippedCartItem[]): {
  inactive: number
  outOfStock: number
  quantityReduced: number
  unpublished: number
} {
  const count = (reason: SkippedCartItem["reason"]) => skipped.filter((item) => item.reason === reason).length;

  return {
    inactive: count("inactive"),
    outOfStock: count("out-of-stock"),
    quantityReduced: count("quantity-reduced"),
    unpublished: count("unpublished"),
  };
}

type TargetLine = { initialQuantity: number; itemId: number; quantity: number };

/**
 * Plans how the guest lines join the customer cart. Every resulting line is capped at
 * `min(stockQuantity, maxQuantityPerLine)`; a line that cannot be bought is dropped and
 * reported, never written with quantity 0. A variant missing from `variants` (the reader
 * cannot see it) counts as inactive and is reported with its title from `unreadableTitles`,
 * or with `DELETED_PRODUCT_TITLE` when its row is gone. Customer lines without a guest line
 * stay untouched.
 */
export function planCartMerge(input: {
  customerItems: MergeLine[];
  guestItems: MergeLine[];
  maxQuantityPerLine: number;
  /** Titles of guest-line variants that `variants` lacks, by variant id. */
  unreadableTitles: ReadonlyMap<number, string>;
  variants: MergeVariant[];
}): MergePlan {
  const variants = new Map(input.variants.map((variant) => [variant.variantId, variant]));
  const targets = new Map<number, TargetLine>(
    input.customerItems.map((item) => [
      item.variantId,
      { initialQuantity: item.quantity, itemId: item.itemId, quantity: item.quantity },
    ]),
  );
  const plan: MergePlan = { deleteItemIds: [], moveItemIds: [], setQuantities: [], skipped: [] };

  for (const guest of input.guestItems) {
    const variant = variants.get(guest.variantId);
    const reason = dropReason(variant);

    if (!variant || reason) {
      plan.deleteItemIds.push(guest.itemId);
      const title = variant?.title ?? input.unreadableTitles.get(guest.variantId) ?? DELETED_PRODUCT_TITLE;

      plan.skipped.push({ reason: reason ?? "inactive", title, variantId: guest.variantId });
      continue;
    }

    const cap = Math.min(variant.stockQuantity, input.maxQuantityPerLine);
    const target = targets.get(guest.variantId);
    const requested = (target?.quantity ?? 0) + guest.quantity;

    if (target) {
      plan.deleteItemIds.push(guest.itemId);
      target.quantity = Math.min(requested, cap);
    } else {
      plan.moveItemIds.push(guest.itemId);
      targets.set(guest.variantId, { initialQuantity: guest.quantity, itemId: guest.itemId, quantity: Math.min(requested, cap) });
    }
    if (requested > cap) {
      plan.skipped.push({ reason: "quantity-reduced", title: variant.title, variantId: guest.variantId });
    }
  }

  for (const target of targets.values()) {
    if (target.quantity !== target.initialQuantity) {
      plan.setQuantities.push({ itemId: target.itemId, quantity: target.quantity });
    }
  }

  return plan;
}
