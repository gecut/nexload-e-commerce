import type { Payload } from "payload";

import { randomInt, randomUUID } from "node:crypto";

import type { Customer, Order, ProductVariant } from "../generated/payload-types";

/**
 * Test-only commerce fixtures for `*.integration.test.ts` files that share one
 * test database. Unique values carry a random suffix so files never collide.
 * Writes skip revalidation: no storefront receives them.
 */

const FIXTURE_CONTEXT = { skipRevalidate: true, } as const;

export async function createFixtureVariant(
  payload: Payload,
  input: { active?: boolean; stockQuantity: number },
): Promise<ProductVariant> {
  const suffix = randomUUID();
  const product = await payload.create({
    collection: "products",
    context: FIXTURE_CONTEXT,
    data: { slug: `fixture-${suffix}`, status: "draft", title: "محصول آزمایشی", },
    overrideAccess: true,
  });

  return payload.create({
    collection: "product-variants",
    context: FIXTURE_CONTEXT,
    data: {
      active: input.active ?? true,
      price: 100_000,
      product: product.id,
      sku: `FIXTURE-${suffix}`,
      stockQuantity: input.stockQuantity,
      title: "پیش‌فرض",
    },
    overrideAccess: true,
  });
}

export async function createFixtureCustomer(payload: Payload): Promise<Customer> {
  return payload.create({
    collection: "customers",
    context: FIXTURE_CONTEXT,
    data: {
      firstName: "مشتری",
      lastName: "آزمایشی",
      phone: `+9891${String(randomInt(0, 100_000_000)).padStart(8, "0")}`,
    },
    overrideAccess: true,
  });
}

export async function createFixtureOrder(
  payload: Payload,
  input: { customer: Customer; items: Array<{ quantity: number; variant: ProductVariant }> },
): Promise<Order> {
  const suffix = randomUUID();
  const order = await payload.create({
    collection: "orders",
    context: FIXTURE_CONTEXT,
    data: {
      customer: input.customer.id,
      customerSnapshot: { firstName: "مشتری", lastName: "آزمایشی", phone: input.customer.phone, },
      discountAmount: 0,
      finalAmount: 0,
      idempotencyKey: suffix,
      number: `FIX-${suffix}`,
      paymentDeadline: new Date(Date.now() + 15 * 60_000).toISOString(),
      shippingAddressSnapshot: {
        addressLine: "خیابان آزمایش",
        city: "تهران",
        plaque: "1",
        postalCode: "1234567890",
        province: "تهران",
        recipientFirstName: "مشتری",
        recipientLastName: "آزمایشی",
        recipientPhone: input.customer.phone,
      },
      shippingAmount: 0,
      shippingMethodSnapshot: { code: "post", deliveryEstimate: "۳ روز", price: 0, title: "پست", },
      status: "pending-payment",
      subtotal: 0,
    },
    overrideAccess: true,
  });

  for (const item of input.items) {
    const productId = typeof item.variant.product === "number"
      ? item.variant.product
      : item.variant.product.id;
    await payload.create({
      collection: "order-items",
      context: FIXTURE_CONTEXT,
      data: {
        lineTotal: item.variant.price * item.quantity,
        order: order.id,
        pricingSnapshot: {
          baseUnitPrice: item.variant.price,
          effectiveUnitPrice: item.variant.price,
          source: "base",
        },
        product: productId,
        productSnapshot: {
          productId: String(productId),
          sku: item.variant.sku,
          slug: `fixture-${productId}`,
          title: "محصول آزمایشی",
          variantId: String(item.variant.id),
          variantTitle: item.variant.title,
        },
        quantity: item.quantity,
        unitPrice: item.variant.price,
        variant: item.variant.id,
      },
      overrideAccess: true,
    });
  }

  return order;
}
