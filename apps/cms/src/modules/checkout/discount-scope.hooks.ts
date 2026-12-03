import type { DiscountScope } from "@repo/schema";
import type {
  CollectionBeforeChangeHook,
  CollectionBeforeDeleteHook,
  PayloadRequest,
} from "payload";

import { APIError } from "payload";

type TargetKind = Exclude<DiscountScope, "all">;

function relationId(value: unknown): number {
  const id = typeof value === "number"
    ? value
    : value && typeof value === "object" && "id" in value
      ? (value as { id?: unknown }).id
      : undefined;

  if (typeof id !== "number" || !Number.isSafeInteger(id) || id < 1) {
    throw new APIError("رابطه تخفیف معتبر نیست.", 400);
  }

  return id;
}

function effectiveValue(
  data: Record<string, unknown>,
  originalDoc: Record<string, unknown> | undefined,
  field: string,
): unknown {
  return Object.hasOwn(data, field) ? data[field] : originalDoc?.[field];
}

function targetCollection(kind: TargetKind): "discount-products" | "discount-categories" {
  return kind === "products" ? "discount-products" : "discount-categories";
}

async function countTargets(
  req: PayloadRequest,
  collection: "discount-products" | "discount-categories",
  discountId: number,
): Promise<number> {
  const result = await req.payload.count({
    collection,
    overrideAccess: false,
    req,
    user: req.user,
    where: { discount: { equals: discountId, }, },
  });

  return result.totalDocs;
}

export const validateDiscountScopeChange: CollectionBeforeChangeHook = async ({
  data,
  originalDoc,
  operation,
  req,
}) => {
  const previous = originalDoc as Record<string, unknown> | undefined;
  const scope = effectiveValue(data, previous, "scope") as DiscountScope | undefined;
  const active = effectiveValue(data, previous, "active") === true;

  if (!scope || !["all", "products", "categories"].includes(scope)) {
    throw new APIError("محدوده تخفیف معتبر نیست.", 400);
  }
  if (operation === "create") {
    if (active && scope !== "all") {
      throw new APIError("تخفیف محدود را ابتدا غیرفعال ذخیره و هدف‌های آن را تعیین کنید.", 400);
    }

    return data;
  }

  const discountId = relationId(originalDoc?.id);
  const [productTargets, categoryTargets] = await Promise.all([
    countTargets(req, "discount-products", discountId),
    countTargets(req, "discount-categories", discountId),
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

export function validateDiscountTargetChange(kind: TargetKind): CollectionBeforeChangeHook {
  return async ({ data, operation, originalDoc, req, }) => {
    const previous = originalDoc as Record<string, unknown> | undefined;
    const discountId = relationId(effectiveValue(data, previous, "discount"));

    if (operation === "update" && previous) {
      const targetField = kind === "products" ? "product" : "category";

      if (
        discountId !== relationId(previous.discount)
        || relationId(effectiveValue(data, previous, targetField)) !== relationId(previous[targetField])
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

export function preventActiveDiscountTargetDelete(kind: TargetKind): CollectionBeforeDeleteHook {
  return async ({ id, req, }) => {
    const target = await req.payload.findByID({
      collection: targetCollection(kind),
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
    const count = await countTargets(req, targetCollection(kind), target.discount.id);

    if (count <= 1) {
      throw new APIError("حذف آخرین هدف تخفیف فعال مجاز نیست؛ ابتدا تخفیف را غیرفعال کنید.", 400);
    }
  };
}
