import type { CollectionBeforeChangeHook, CollectionConfig } from "payload";

import { productVariantEntity } from "@repo/schema/catalog/product-variant";
import { APIError } from "payload";

import { productRelationTags, revalidator } from "@/modules/integration";
import { mergeSearchHooks, productRelationSearchHooks } from "@/modules/search";
import { publishedOrStaff, staffOnly } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

type PricingTierInput = {
  minimumQuantity: number
};

const hasOwn = <Key extends PropertyKey>(
  value: object,
  key: Key,
): value is object & Record<Key, unknown> => Object.hasOwn(value, key);

function isPricingTierInput(value: unknown): value is PricingTierInput {
  return value !== null
    && typeof value === "object"
    && "minimumQuantity" in value
    && typeof value.minimumQuantity === "number";
}

function pricingValue(
  data: Record<string, unknown>,
  originalDoc: Record<string, unknown> | undefined,
  field: "price" | "compareAtPrice",
): unknown {
  return hasOwn(data, field) ? data[field] : originalDoc?.[field];
}

const validateVariantPricing: CollectionBeforeChangeHook = ({
  data,
  originalDoc,
}) => {
  const incomingData = data as Record<string, unknown>;
  const previousData = originalDoc as Record<string, unknown> | undefined;
  const price = pricingValue(incomingData, previousData, "price");
  const compareAtPrice = pricingValue(incomingData, previousData, "compareAtPrice");

  if (typeof price === "number"
    && typeof compareAtPrice === "number"
    && compareAtPrice <= price) {
    throw new APIError(
      "قیمت پیش از تخفیف باید از قیمت بیشتر باشد. اگر تخفیفی وجود ندارد، این فیلد را خالی بگذارید.",
      400,
    );
  }

  if (!Object.hasOwn(data, "pricingTiers") || !Array.isArray(data.pricingTiers)) {
    return data;
  }

  const tiers = data.pricingTiers;
  const firstTierIndexByMinimumQuantity = new Map<number, number>();
  let previousTier: PricingTierInput | undefined;

  for (const [index, tier] of tiers.entries()) {
    if (!isPricingTierInput(tier)) continue;

    const firstIndex = firstTierIndexByMinimumQuantity.get(tier.minimumQuantity);

    if (firstIndex !== undefined) {
      throw new APIError(
        `حداقل تعداد «${tier.minimumQuantity}» در پله ${index + 1} تکراری است؛ این مقدار پیش‌تر در پله ${firstIndex + 1} ثبت شده است.`,
        400,
      );
    }

    if (previousTier && tier.minimumQuantity <= previousTier.minimumQuantity) {
      throw new APIError(
        `ترتیب پله‌های قیمت نامعتبر است: حداقل تعداد پله ${index + 1} («${tier.minimumQuantity}») باید بیشتر از پله ${index} («${previousTier.minimumQuantity}») باشد.`,
        400,
      );
    }

    firstTierIndexByMinimumQuantity.set(tier.minimumQuantity, index);
    previousTier = tier;
  }

  return data;
};

export const ProductVariants: CollectionConfig = {
  slug: "product-variants",
  labels: { plural: "تنوع‌های محصول", singular: "تنوع محصول", },
  defaultSort: "sku",
  access: {
    create: staffOnly,
    delete: staffOnly,
    read: publishedOrStaff("active", true),
    update: staffOnly,
  },
  admin: {
    defaultColumns: ["sku", "product", "price", "stockQuantity", "active"],
    group: "فروشگاه",
    listSearchableFields: ["sku", "title"],
    useAsTitle: "sku",
  },
  fields: payloadFields(productVariantEntity).all(),
  hooks: mergeSearchHooks({
    ...revalidator.hooks("product-variants", {
      isPublic: (doc,) => doc.active !== false,
      tags: ({ doc, },) => productRelationTags(doc,),
    },),
    beforeChange: [validateVariantPricing],
  }, productRelationSearchHooks()),
};
