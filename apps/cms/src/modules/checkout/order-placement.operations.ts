import type { PayloadRequest } from "payload";

import { freeShippingGap, shippingCost } from "@repo/schema/checkout/shipping-policy";

import { requireCustomer } from "@/modules/auth";
import { toAddress } from "@/modules/customers";

import type { Address } from "../../generated/payload-types";
import type { CheckoutHandlers } from "./order-placement.types";

import { placeOrderHandler } from "./_place-order.operations";
import { checkoutTotals, findShippingOption, resolveCheckout } from "./_resolve.service";
import { previewOperationError } from "./conflict.errors";

/** The customer's addresses, the default first, then the newest. */
async function listCustomerAddresses(req: PayloadRequest, customerId: string | number): Promise<Address[]> {
  const result = await req.payload.find({
    collection: "addresses",
    depth: 0,
    limit: 100,
    overrideAccess: false,
    req,
    sort: ["-isDefault", "-createdAt"],
    where: { customer: { equals: customerId, }, },
  });

  return result.docs;
}

export const checkoutHandlers: CheckoutHandlers = {
  placeOrder: placeOrderHandler,

  async preview({ errors, input, req }) {
    await requireCustomer(req, errors, input.customerId);
    const startedAt = Date.now();

    try {
      const addresses = await listCustomerAddresses(req, input.customerId);
      const checkout = await resolveCheckout(req, {
        addressId: input.addressId ?? addresses[0]?.id,
        customerId: input.customerId,
        discountCode: input.discountCode,
        now: new Date(startedAt),
      });
      // A preview never rejects a method: it falls back to the first available one and reports the choice.
      const shipping = findShippingOption(checkout.shippingOptions, input.shippingMethodId)
        ?? checkout.shippingOptions[0]
        ?? null;
      const { finalAmount, shippingAmount, } = checkoutTotals(checkout, shipping);

      if (input.discountCode !== undefined && checkout.discount === null) {
        throw new Error("DISCOUNT_NOT_FOUND");
      }

      return {
        addresses: addresses.map(toAddress),
        availableShippingMethods: checkout.shippingOptions.map((option) => ({
          deliveryEstimate: option.method.deliveryEstimate,
          description: option.method.description ?? null,
          freeShippingGap: freeShippingGap(option, checkout.shippingContext),
          id: option.id,
          paymentMode: option.paymentMode,
          price: shippingCost(option, checkout.shippingContext),
          provider: option.method.provider,
          title: option.method.title,
        })),
        discountAmount: checkout.discountResult.discountAmount,
        discountedSubtotal: checkout.discountResult.discountedSubtotal,
        discountResult: checkout.discountResult,
        finalAmount,
        selectedAddressId: checkout.address?.id ?? null,
        selectedShippingMethodId: shipping?.id ?? null,
        shippingAmount,
        subtotal: checkout.subtotal,
        taxAmount: checkout.taxAmount,
        // The snapshot is null when no tax applies, so a disabled tax never reads as included.
        taxIncludedInPrices: checkout.taxSnapshot?.pricesIncludeTax ?? false,
      };
    } catch (error) {
      throw previewOperationError(errors, error, startedAt);
    }
  },
};
