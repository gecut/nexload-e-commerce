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
      throw new APIError("این مورد برای این کد تخفیف قابل انتخاب نیست. آن را بردارید و مورد دیگری انتخاب کنید.", 409);
    }
    if (target.discount.active !== true) return;
    const count = await countDiscountTargets(req, discountTargetCollection(kind), target.discount.id);

    if (count <= 1) {
      throw new APIError("این تنها مورد این کد است. اول کد را خاموش و ذخیره کنید.", 400);
    }
  };
}
