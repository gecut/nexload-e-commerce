import {
  PricingConfigurationError,
  validatePricingTierRange,
} from "@repo/schema";
import { APIError } from "payload";

import type {
  CollectionBeforeChangeHook,
  CollectionBeforeDeleteHook,
} from "payload";

function relationId(value: unknown): number {
  const id = typeof value === "number"
    ? value
    : value && typeof value === "object" && "id" in value
      ? (value as { id?: unknown }).id
      : undefined;
  if (typeof id !== "number" || !Number.isSafeInteger(id) || id < 1) {
    throw new APIError("رابطه قیمت‌گذاری معتبر نیست.", 400);
  }
  return id;
}

function effectiveValue(
  data: Record<string, unknown>,
  originalDoc: Record<string, unknown> | undefined,
  name: string,
): unknown {
  return Object.hasOwn(data, name) ? data[name] : originalDoc?.[name];
}

function pricingError(error: unknown): never {
  if (error instanceof PricingConfigurationError) {
    throw new APIError("بازه تعداد قیمت‌گذاری معتبر نیست.", 400);
  }
  throw error;
}

export const validatePricingTierChange: CollectionBeforeChangeHook = async ({
  data,
  operation,
  originalDoc,
  req,
}) => {
  const previous = originalDoc as Record<string, unknown> | undefined;
  const productId = relationId(effectiveValue(data, previous, "product"));
  if (
    operation === "update"
    && previous
    && productId !== relationId(previous.product)
  ) {
    throw new APIError("تغییر محصول سطح قیمت پس از ایجاد مجاز نیست.", 400);
  }
  const minimumQuantity = effectiveValue(data, previous, "minimumQuantity");
  const maximumQuantity = effectiveValue(data, previous, "maximumQuantity");
  const active = effectiveValue(data, previous, "active") === true;

  try {
    validatePricingTierRange({
      maximumQuantity: maximumQuantity == null ? null : Number(maximumQuantity),
      minimumQuantity: Number(minimumQuantity),
    });
  } catch (error) {
    pricingError(error);
  }

  if (!active) return data;
  if (operation === "create" || typeof originalDoc?.id !== "number") {
    throw new APIError("ابتدا سطح قیمت را غیرفعال ذخیره و قیمت همه تنوع‌های فعال را ثبت کنید.", 400);
  }

  const activeTiers = await req.payload.find({
    collection: "pricing-tiers",
    depth: 0,
    overrideAccess: false,
    pagination: false,
    req,
    user: req.user,
    where: {
      and: [
        { product: { equals: productId, }, },
        { active: { equals: true, }, },
      ],
    },
  });
  const minimum = Number(minimumQuantity);
  const maximum = maximumQuantity == null ? Number.POSITIVE_INFINITY : Number(maximumQuantity);
  if (activeTiers.docs.some((tier) => (
    tier.id !== originalDoc.id
    && tier.minimumQuantity <= maximum
    && minimum <= (tier.maximumQuantity ?? Number.POSITIVE_INFINITY)
  ))) {
    throw new APIError("بازه این سطح با یک سطح قیمت فعال هم‌پوشانی دارد.", 400);
  }

  const variants = await req.payload.find({
    collection: "product-variants",
    depth: 0,
    overrideAccess: false,
    pagination: false,
    req,
    user: req.user,
    where: {
      and: [
        { product: { equals: productId, }, },
        { active: { equals: true, }, },
      ],
    },
  });
  const prices = await req.payload.find({
    collection: "pricing-tier-prices",
    depth: 0,
    overrideAccess: false,
    pagination: false,
    req,
    user: req.user,
    where: { pricingTier: { equals: originalDoc.id, }, },
  });
  const pricedVariants = new Set(prices.docs.map((price) => relationId(price.variant)));
  if (variants.docs.some((variant) => !pricedVariants.has(variant.id))) {
    throw new APIError("برای همه تنوع‌های فعال محصول قیمت این سطح را ثبت کنید.", 400);
  }
  return data;
};

async function requireCompatibleTierPrice(
  data: Record<string, unknown>,
  originalDoc: Record<string, unknown> | undefined,
  req: Parameters<CollectionBeforeChangeHook>[0]["req"],
): Promise<void> {
  const tierId = relationId(effectiveValue(data, originalDoc, "pricingTier"));
  const variantId = relationId(effectiveValue(data, originalDoc, "variant"));
  const tier = await req.payload.findByID({
    collection: "pricing-tiers",
    depth: 0,
    id: tierId,
    overrideAccess: false,
    req,
    user: req.user,
  });
  const variant = await req.payload.findByID({
    collection: "product-variants",
    depth: 0,
    id: variantId,
    overrideAccess: false,
    req,
    user: req.user,
  });
  if (relationId(tier.product) !== relationId(variant.product)) {
    throw new APIError("تنوع انتخاب‌شده متعلق به محصول این سطح قیمت نیست.", 400);
  }
}

export const validatePricingTierPriceChange: CollectionBeforeChangeHook = async ({
  data,
  originalDoc,
  req,
}) => {
  await requireCompatibleTierPrice(
    data,
    originalDoc as Record<string, unknown> | undefined,
    req,
  );
  return data;
};

export const preventActiveTierPriceDelete: CollectionBeforeDeleteHook = async ({
  id,
  req,
}) => {
  const price = await req.payload.findByID({
    collection: "pricing-tier-prices",
    depth: 1,
    id,
    overrideAccess: false,
    req,
    user: req.user,
  });
  if (
    typeof price.pricingTier !== "number"
    && price.pricingTier.active === true
    && typeof price.variant !== "number"
    && price.variant.active !== false
  ) {
    throw new APIError("حذف قیمت از سطح فعال مجاز نیست؛ ابتدا سطح را بازنشسته کنید.", 400);
  }
};

export const validateActiveVariantPricing: CollectionBeforeChangeHook = async ({
  data,
  operation,
  originalDoc,
  req,
}) => {
  const previous = originalDoc as Record<string, unknown> | undefined;
  const active = effectiveValue(data, previous, "active") !== false;
  const productId = relationId(effectiveValue(data, previous, "product"));
  if (
    operation === "update"
    && previous
    && productId !== relationId(previous.product)
  ) {
    throw new APIError("تغییر محصول تنوع پس از ایجاد مجاز نیست.", 400);
  }
  if (!active) return data;
  const tiers = await req.payload.find({
    collection: "pricing-tiers",
    depth: 0,
    overrideAccess: false,
    pagination: false,
    req,
    user: req.user,
    where: {
      and: [
        { product: { equals: productId, }, },
        { active: { equals: true, }, },
      ],
    },
  });
  if (tiers.docs.length === 0) return data;
  if (operation === "create" || typeof originalDoc?.id !== "number") {
    throw new APIError("برای فعال‌سازی تنوع، ابتدا قیمت آن را در همه سطح‌های فعال ثبت کنید.", 400);
  }
  const prices = await req.payload.find({
    collection: "pricing-tier-prices",
    depth: 0,
    overrideAccess: false,
    pagination: false,
    req,
    user: req.user,
    where: {
      and: [
        { pricingTier: { in: tiers.docs.map((tier) => tier.id), }, },
        { variant: { equals: originalDoc.id, }, },
      ],
    },
  });
  const coveredTiers = new Set(prices.docs.map((price) => relationId(price.pricingTier)));
  if (tiers.docs.some((tier) => !coveredTiers.has(tier.id))) {
    throw new APIError("برای فعال‌سازی تنوع، قیمت آن را در همه سطح‌های فعال ثبت کنید.", 400);
  }
  return data;
};
