import type { CollectionBeforeDeleteHook } from "payload";

import { APIError } from "payload";

import {
  countDiscountTargets,
  discountTargetCollection,
  type DiscountTargetKind,
} from "./_discount-target.service";

export function preventActiveDiscountTargetDelete(kind: DiscountTargetKind): CollectionBeforeDeleteHook {
  return async ({ id, req, }) => {
    const target = await req.payload.findByID({
      collection: discountTargetCollection(kind),
      depth: 1,
      id,
      overrideAccess: false,
      req,
      user: req.user,
    });

    if (typeof target.discount === "number") {
      throw new APIError("رابطه تخفیف به‌درستی بارگذاری نشد.", 409);
    }
    if (target.discount.active !== true) return;
    const count = await countDiscountTargets(req, discountTargetCollection(kind), target.discount.id);

    if (count <= 1) {
      throw new APIError("حذف آخرین هدف تخفیف فعال مجاز نیست؛ ابتدا تخفیف را غیرفعال کنید.", 400);
    }
  };
}
