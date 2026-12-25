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
        throw new APIError("این مورد برای این کد تخفیف قابل انتخاب نیست. آن را بردارید و مورد دیگری انتخاب کنید.", 400);
      }
    }
    const discount = await req.payload.findByID({
      collection: "discounts",
      depth: 0,
      id: discountId,
      joins: false,
      overrideAccess: false,
      req,
      user: req.user,
    });

    // The page shows the table of an unsaved choice, so what is missing is a save of the code and not another product.
    if (discount.scope !== kind) {
      throw new APIError("انتخاب تازه شما برای کالاهای این کد هنوز ذخیره نشده است. اول کد را ذخیره کنید، بعد کالا یا دسته‌بندی را اضافه کنید.", 400);
    }

    return data;
  };
}
