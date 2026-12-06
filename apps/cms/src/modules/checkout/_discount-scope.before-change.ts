import type { DiscountScope } from "@repo/schema";
import type { CollectionBeforeChangeHook } from "payload";

import { APIError } from "payload";

import {
  countDiscountTargets,
  discountRelationId,
  effectiveDiscountField,
} from "./_discount-target.service";

export const validateDiscountScopeChange: CollectionBeforeChangeHook = async ({
  data,
  originalDoc,
  operation,
  req,
}) => {
  const previous = originalDoc as Record<string, unknown> | undefined;
  const scope = effectiveDiscountField(data, previous, "scope") as DiscountScope | undefined;
  const active = effectiveDiscountField(data, previous, "active") === true;

  if (!scope || !["all", "products", "categories"].includes(scope)) {
    throw new APIError("محدوده تخفیف معتبر نیست.", 400);
  }
  if (operation === "create") {
    if (active && scope !== "all") {
      throw new APIError("تخفیف محدود را ابتدا غیرفعال ذخیره و هدف‌های آن را تعیین کنید.", 400);
    }

    return data;
  }

  const discountId = discountRelationId(originalDoc?.id);
  const [productTargets, categoryTargets] = await Promise.all([
    countDiscountTargets(req, "discount-products", discountId),
    countDiscountTargets(req, "discount-categories", discountId),
  ]);
  const incompatible = scope === "all"
    ? productTargets + categoryTargets > 0
    : scope === "products"
      ? categoryTargets > 0
      : productTargets > 0;

  if (incompatible) {
    throw new APIError("پیش از تغییر محدوده، رابطه‌های قبلی تخفیف را حذف کنید.", 400);
  }
  if (active && scope === "products" && productTargets === 0) {
    throw new APIError("برای فعال‌سازی این تخفیف حداقل یک محصول انتخاب کنید.", 400);
  }
  if (active && scope === "categories" && categoryTargets === 0) {
    throw new APIError("برای فعال‌سازی این تخفیف حداقل یک دسته انتخاب کنید.", 400);
  }

  return data;
};
