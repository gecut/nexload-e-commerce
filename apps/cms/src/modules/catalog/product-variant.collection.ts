import type { CollectionBeforeChangeHook, CollectionConfig } from "payload";

import {
  PricingConfigurationError,
  toVariantSale,
  validateVariantSale,
  type VariantSaleFields,
} from "@repo/schema/catalog/product-pricing";
import { productVariantEntity } from "@repo/schema/catalog/product-variant";
import { APIError } from "payload";

import { revalidator, variantTags } from "@/modules/integration";
import { mergeSearchHooks, productRelationSearchHooks } from "@/modules/search";
import { formatStaffNumber, publishedOrStaff, staffOnly } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { lockBulkVariants } from "./_variant-bulk-lock.service";
import { clearVariantRelations } from "./_variant-delete.service";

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

const saleFieldNames = ["price", "salePrice", "saleFrom", "saleUntil"] as const;

/** The price and the sale as they will be stored: a save may send only some of them. */
function storedSale(
  data: Record<string, unknown>,
  originalDoc: Record<string, unknown> | undefined,
): VariantSaleFields & { price?: unknown } {
  return Object.fromEntries(saleFieldNames.map((name) => (
    [name, hasOwn(data, name) ? data[name] : originalDoc?.[name]]
  )));
}

function saleRefusal(fields: VariantSaleFields, price: number): string {
  const sale = toVariantSale(fields);

  if (sale === null) {
    return "برای حراج، قیمت، شروع و پایان آن را با هم پر کنید. اگر حراج ندارید، هر سه را خالی بگذارید.";
  }

  return sale.price >= price
    ? "«قیمت حراج» باید از «قیمت فروش» کمتر باشد."
    : "«پایان حراج» باید بعد از «شروع حراج» باشد.";
}

const validateVariantPricing: CollectionBeforeChangeHook = ({
  data,
  originalDoc,
}) => {
  const { price, ...sale } = storedSale(data, originalDoc);

  if (typeof price === "number") {
    try {
      validateVariantSale({ ...sale, price, });
    } catch (error) {
      if (!(error instanceof PricingConfigurationError)) throw error;
      throw new APIError(saleRefusal(sale, price), 400);
    }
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
  fields: [
    ...payloadFields(productVariantEntity).all(),
    {
      name: "waitingAlerts",
      type: "ui",
      label: "مشتری‌های منتظر",
      admin: {
        components: {
          Cell: "@/admin/stock-alerts/waiting-count.comp#WaitingCountCell",
          Field: "@/admin/stock-alerts/waiting-count.comp#WaitingCountField",
        },
        disableBulkEdit: true,
      },
    }
  ],
  hooks: mergeSearchHooks({
    ...revalidator.hooks("product-variants", {
      // The rule itself decides what a visitor sees.
      isPublic: () => true,
      tags: ({ doc, previousDoc, },) => variantTags(doc, previousDoc,),
    },),
    beforeChange: [validateVariantPricing],
    beforeDelete: [clearVariantRelations],
    beforeOperation: [lockBulkVariants],
  }, productRelationSearchHooks()),
};
