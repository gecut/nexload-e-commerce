import type { CollectionBeforeChangeHook, CollectionConfig } from "payload";

import { productVariantEntity } from "@repo/schema/catalog/product-variant";
import { APIError } from "payload";

import { productRelationTags, revalidator } from "@/modules/integration";
import { mergeSearchHooks, productRelationSearchHooks } from "@/modules/search";
import { formatStaffNumber, publishedOrStaff, staffOnly } from "@/shared/lib";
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
      "«قیمت قبل از تخفیف» باید از «قیمت فروش» بیشتر باشد. اگر تخفیف ندارید، آن را خالی بگذارید.",
      400,
    );
  }

  if (!Object.hasOwn(data, "pricingTiers") || !Array.isArray(data.pricingTiers)) {
    return data;
  }

  let previousTier: PricingTierInput | undefined;

  for (const [index, tier] of data.pricingTiers.entries()) {
    if (!isPricingTierInput(tier)) continue;
    if (previousTier && tier.minimumQuantity <= previousTier.minimumQuantity) {
      throw new APIError(
        `تعداد هر پله باید از پله قبلی بیشتر باشد. پله ${formatStaffNumber(index + 1)} را درست کنید.`,
        400,
      );
    }
    previousTier = tier;
  }

  return data;
};

export const ProductVariants: CollectionConfig = {
  slug: "product-variants",
  labels: { plural: "مدل‌های محصول", singular: "مدل محصول", },
  defaultSort: "sku",
  access: {
    create: staffOnly,
    delete: staffOnly,
    read: publishedOrStaff("active", true),
    update: staffOnly,
  },
  admin: {
    description: "قیمت و موجودی هر مدل. برای تغییر قیمت یا موجودی، مدل را باز کنید.",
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
