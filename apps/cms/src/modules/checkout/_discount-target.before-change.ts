import type { CollectionBeforeChangeHook } from "payload";

import { APIError } from "payload";

import {
  discountRelationId,
  type DiscountTargetKind,
  effectiveDiscountField,
} from "./_discount-target.service";

export function validateDiscountTargetChange(kind: DiscountTargetKind): CollectionBeforeChangeHook {
  return async ({ data, operation, originalDoc, req, }) => {
    const previous = originalDoc as Record<string, unknown> | undefined;
    const discountId = discountRelationId(effectiveDiscountField(data, previous, "discount"));

    if (operation === "update" && previous) {
      const targetField = kind === "products" ? "product" : "category";

      if (
        discountId !== discountRelationId(previous.discount)
        || discountRelationId(effectiveDiscountField(data, previous, targetField)) !== discountRelationId(previous[targetField])
      ) {
        throw new APIError("تغییر رابطه هدف تخفیف مجاز نیست؛ رابطه را دوباره بسازید.", 400);
      }
    }
    const discount = await req.payload.findByID({
      collection: "discounts",
      depth: 0,
      id: discountId,
      overrideAccess: false,
      req,
      user: req.user,
    });

    if (discount.scope !== kind) {
      throw new APIError("نوع هدف با محدوده تخفیف سازگار نیست.", 400);
    }

    return data;
  };
}
