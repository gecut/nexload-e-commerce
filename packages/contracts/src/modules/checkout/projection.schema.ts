import { addressEntity, discountEvaluationResultSchema, shippingMethodEntity } from "@repo/schema";
import * as z from "zod";

import { moneyAmountSchema } from "../../shared/lib/index";
import { addressOutputSchema } from "../customers/index";

/**
 * The checkout state for one cart, address, method and code. With no address
 * the lists are empty, both selected ids are null and shipping is 0.
 */
export const checkoutPreviewSchema = z.object({
  addresses: z.array(addressOutputSchema),
  availableShippingMethods: z.array(z.object({
    deliveryEstimate: shippingMethodEntity.fields.deliveryEstimate.schema,
    description: shippingMethodEntity.fields.description.schema,
    /** How much more to spend for free shipping; null when the method offers none. */
    freeShippingGap: moneyAmountSchema.nullable(),
    id: shippingMethodEntity.idSchema,
    paymentMode: shippingMethodEntity.fields.paymentMode.schema,
    /** The shipping this order would pay with the method. */
    price: moneyAmountSchema,
    provider: shippingMethodEntity.fields.provider.schema,
    title: shippingMethodEntity.fields.title.schema,
  })),
  discountAmount: moneyAmountSchema,
  discountedSubtotal: moneyAmountSchema,
  discountResult: discountEvaluationResultSchema,
  finalAmount: moneyAmountSchema,
  selectedAddressId: addressEntity.idSchema.nullable(),
  selectedShippingMethodId: shippingMethodEntity.idSchema.nullable(),
  shippingAmount: moneyAmountSchema,
  subtotal: moneyAmountSchema,
  taxAmount: moneyAmountSchema,
  taxIncludedInPrices: z.boolean(),
});
