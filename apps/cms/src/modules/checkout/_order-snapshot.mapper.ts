import type { RequiredDataFromCollectionSlug } from "payload";

import type { Address } from "../../generated/payload-types";
import type { CheckoutHandlers } from "./order-placement.types";
import type { ResolvedCheckout, ResolvedItem, ShippingOption } from "./resolution.types";

type PlaceOrderInput = Parameters<CheckoutHandlers["placeOrder"]>[0]["input"];

type OrderTotals = {
  address: Address;
  finalAmount: number;
  number: string;
  shipping: ShippingOption;
  shippingAmount: number;
};

/** The address as an order keeps it. */
export function toAddressSnapshot(address: Address) {
  return {
    addressLine: address.addressLine,
    city: address.city,
    plaque: address.plaque,
    postalCode: address.postalCode,
    province: address.province,
    recipientFirstName: address.recipientFirstName,
    recipientLastName: address.recipientLastName,
    recipientPhone: address.recipientPhone,
    unit: address.unit ?? null,
  };
}

/** The order row of a resolved checkout, with its customer, discount, address and shipping snapshots. */
export function toOrderData(
  input: PlaceOrderInput,
  checkout: ResolvedCheckout,
  { address, finalAmount, number, shipping, shippingAmount, }: OrderTotals,
) {
  const { settings, } = checkout;
  const selectedDiscount = checkout.discount;
  const discountSnapshot =
    selectedDiscount && selectedDiscount.kind
      ? {
          amount: checkout.discountResult.discountAmount,
          code: selectedDiscount.code,
          eligibleSubtotal: checkout.discountResult.eligibleSubtotal,
          kind: selectedDiscount.kind,
          scope: checkout.discountResult.scope,
          value:
            selectedDiscount.kind === "percentage"
              ? (selectedDiscount.basisPoints ?? 0)
              : (selectedDiscount.fixedAmount ?? 0),
        }
      : undefined;
  const orderData = {
    customer: Number(input.customerId),
    customerSnapshot: {
      firstName: checkout.customer.firstName ?? "",
      lastName: checkout.customer.lastName ?? "",
      phone: checkout.customer.phone,
    },
    discountAmount: checkout.discountResult.discountAmount,
    discountSnapshot,
    finalAmount,
    idempotencyKey: input.idempotencyKey,
    number,
    paymentDeadline: new Date(
      Date.now() + settings.paymentTimeoutMinutes * 60_000,
    ).toISOString(),
    shippingAddressSnapshot: toAddressSnapshot(address),
    shippingAmount,
    shippingMethodSnapshot: {
      code: shipping.method.code,
      deliveryEstimate: shipping.method.deliveryEstimate,
      freeAbove: shipping.freeAbove,
      paymentMode: shipping.paymentMode,
      price: shippingAmount,
      provider: shipping.method.provider,
      title: shipping.method.title,
      trackingUrlTemplate: shipping.method.trackingUrlTemplate ?? null,
    },
    sourceCart: checkout.cart.id,
    status: "pending-payment",
    subtotal: checkout.subtotal,
    taxAmount: checkout.taxAmount,
    taxSnapshot: checkout.taxSnapshot,
  } satisfies RequiredDataFromCollectionSlug<"orders">;

  return orderData;
}

/** The order-item row of a resolved cart line, with its product and pricing snapshots. */
export function toOrderItemData(orderId: number, resolved: ResolvedItem) {
  return {
    lineTotal: resolved.lineTotal,
    order: orderId,
    product: resolved.product.id,
    productSnapshot: {
      productId: String(resolved.product.id),
      sku: resolved.variant.sku,
      slug: resolved.product.slug,
      title: resolved.product.title,
      variantId: String(resolved.variant.id),
      variantTitle: resolved.variant.title,
    },
    quantity: resolved.quantity,
    pricingSnapshot: {
      baseUnitPrice: resolved.baseUnitPrice,
      discountBasisPoints:
        resolved.appliedTier?.discountBasisPoints ?? null,
      effectiveUnitPrice: resolved.unitPrice,
      minimumQuantity: resolved.appliedTier?.minimumQuantity ?? null,
      source: resolved.pricingSource,
    },
    unitPrice: resolved.unitPrice,
    variant: resolved.variant.id,
  } satisfies RequiredDataFromCollectionSlug<"order-items">;
}
