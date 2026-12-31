import { cartItemEntity, discountEvaluationResultSchema, productVariantEntity } from "@repo/schema";
import * as z from "zod";

import { moneyAmountSchema } from "../../shared/lib/index";
import {
  pricingSnapshotSchema,
  productCardSchema,
  productVariantProjectionSchema,
  variantPricingTierProjectionSchema
} from "../catalog/index";

export const cartProjectionSchema = z.object({
  id: z.string().min(1),
  items: z.array(z.object({
    appliedTier: variantPricingTierProjectionSchema.nullable(),
    baseUnitPrice: moneyAmountSchema,
    id: cartItemEntity.idSchema,
    lineTotal: moneyAmountSchema,
    nextTier: variantPricingTierProjectionSchema.nullable(),
    pricingSource: pricingSnapshotSchema.shape.source,
    product: productCardSchema.pick({
      id: true,
      image: true,
      slug: true,
      title: true,
    }),
    quantity: cartItemEntity.fields.quantity.schema,
    savingsAmount: moneyAmountSchema,
    unitPrice: moneyAmountSchema,
    variant: productVariantProjectionSchema.pick({
      id: true,
      sku: true,
      title: true,
    }),
  })),
  subtotal: moneyAmountSchema,
});

/** A guest cart line that a merge dropped or reduced. */
export const skippedCartItemSchema = z.object({
  reason: z.enum(["inactive", "out-of-stock", "quantity-reduced", "unpublished"]),
  title: z.string().min(1),
  variantId: productVariantEntity.idSchema,
});

export type SkippedCartItem = z.infer<typeof skippedCartItemSchema>;

export const cartQuoteSchema = cartProjectionSchema.extend({
  discountedSubtotal: moneyAmountSchema,
  discountResult: discountEvaluationResultSchema,
  eligibleSubtotal: moneyAmountSchema,
});
