import type { Payload } from "payload";

import { createHmac, randomInt, randomUUID } from "node:crypto";

import { cmsOperations, commerceOperationErrors } from "@repo/contracts/cms";
import { createLocalReq } from "payload";

import type {
  Address,
  Cart,
  Customer,
  CustomOrder,
  Order,
  Payment,
  PaymentAttempt,
  PaymentSettlement,
  Product,
  ProductVariant,
  ShippingMethod,
  Staff,
} from "@/generated/payload-types";
import type { InvoiceTarget } from "@/shared/lib";

import { CMSOperationError } from "@nexload-sdk/payload-operations/errors";

/**
 * Test-only commerce fixtures for `*.integration.test.ts` files that share one
 * test database. Unique values carry a random suffix so files never collide.
 * Writes skip revalidation: no storefront receives them.
 */

const FIXTURE_CONTEXT = { skipRevalidate: true, } as const;

/**
 * A variant of a new product; `published` also files the product in a new category and publishes it. `product` and
 * `variant` override fields of the two rows.
 */
export async function createFixtureVariant(
  payload: Payload,
  input: {
    active?: boolean;
    product?: Partial<Pick<Product, "brand" | "createdAt" | "salesScore" | "title">>;
    published?: boolean;
    stockQuantity: number;
    variant?: Partial<Pick<ProductVariant, "price" | "pricingTiers" | "saleFrom" | "saleLive" | "salePrice" | "saleUntil">>;
  },
): Promise<ProductVariant> {
  const { EMPTY_REVIEW_AGGREGATES } = await import("@/modules/reviews");
  const suffix = randomUUID();
  const product = await payload.create({
    collection: "products",
    context: FIXTURE_CONTEXT,
    data: {
      ...EMPTY_REVIEW_AGGREGATES,
      salesScore: 0,
      slug: `fixture-${suffix}`,
      slugLock: false,
      status: "draft",
      title: "محصول آزمایشی",
      ...input.product,
    },
    overrideAccess: true,
  });
  const variant = await payload.create({
    collection: "product-variants",
    context: FIXTURE_CONTEXT,
    data: {
      active: input.active ?? true,
      price: 100_000,
      product: product.id,
      sku: `FIXTURE-${suffix}`,
      stockQuantity: input.stockQuantity,
      title: "پیش‌فرض",
      ...input.variant,
    },
    overrideAccess: true,
  });

  if (!input.published) return variant;
  const category = await payload.create({
    collection: "categories",
    context: FIXTURE_CONTEXT,
    data: { slug: `fixture-${suffix}`, slugLock: false, title: "دسته آزمایشی", },
    overrideAccess: true,
  });

  await payload.create({
    collection: "product-categories",
    context: FIXTURE_CONTEXT,
    data: { category: category.id, product: product.id, },
    overrideAccess: true,
  });
  await payload.update({
    collection: "products",
    context: FIXTURE_CONTEXT,
    data: { status: "published", },
    id: product.id,
    overrideAccess: true,
  });

  return variant;
}

export async function createFixtureCustomer(payload: Payload): Promise<Customer> {
  return payload.create({
    collection: "customers",
    context: FIXTURE_CONTEXT,
    data: {
      firstName: "مشتری",
      lastName: "آزمایشی",
      phone: `+9891${String(randomInt(0, 100_000_000)).padStart(8, "0")}`,
      sessionVersion: 1,
    },
    overrideAccess: true,
  });
}

export async function createFixtureAddress(
  payload: Payload,
  customer: Customer,
  input: { isDefault?: boolean } = {},
): Promise<Address> {
  return payload.create({
    collection: "addresses",
    context: FIXTURE_CONTEXT,
    data: {
      addressLine: "خیابان آزمایش",
      city: "تهران",
      customer: customer.id,
      isDefault: input.isDefault ?? false,
      plaque: "1",
      postalCode: "1234567890",
      province: "تهران",
      recipientFirstName: "مشتری",
      recipientLastName: "آزمایشی",
      recipientPhone: customer.phone,
    },
    overrideAccess: true,
  });
}

/** An active prepaid post method for every province at 50,000 Toman; `input` overrides any rule. */
export async function createFixtureShippingMethod(
  payload: Payload,
  input: Partial<Pick<
    ShippingMethod,
    "freeAbove" | "maximumOrderAmount" | "minimumItemCount" | "minimumOrderAmount" | "paymentMode" | "price" | "provider" | "provinces"
  >> = {},
): Promise<ShippingMethod> {
  return payload.create({
    collection: "shipping-methods",
    context: FIXTURE_CONTEXT,
    data: {
      active: true,
      availableIn: "storefront",
      code: `fixture-${randomUUID()}`,
      deliveryEstimate: "۳ روز",
      paymentMode: "prepaid",
      price: 50_000,
      provider: "post",
      title: "پست",
      ...input,
    },
    overrideAccess: true,
  });
}

/** An active cart holding the given lines, owned by a customer or by an anonymous session. */
export async function createFixtureCart(
  payload: Payload,
  input: ({ customer: Customer } | { anonymousSessionId: string }) & { items: Array<{ quantity: number; variant: ProductVariant }> },
): Promise<Cart> {
  const cart = await payload.create({
    collection: "carts",
    context: FIXTURE_CONTEXT,
    data: "customer" in input
      ? { customer: input.customer.id, status: "active", }
      : { anonymousSessionId: input.anonymousSessionId, status: "active", },
    overrideAccess: true,
  });

  for (const item of input.items) {
    await payload.create({
      collection: "cart-items",
      context: FIXTURE_CONTEXT,
      data: { cart: cart.id, quantity: item.quantity, variant: item.variant.id, },
      overrideAccess: true,
    });
  }

  return cart;
}

export async function createFixtureOrder(
  payload: Payload,
  input: {
    createdAt?: Date;
    customer: Customer;
    finalAmount?: number;
    items: Array<{ quantity: number; variant: ProductVariant }>;
    paymentDeadline?: string;
    paymentMode?: Order["shippingMethodSnapshot"]["paymentMode"];
    shippingProvider?: Order["shippingMethodSnapshot"]["provider"];
    status?: Order["status"];
    taxSnapshot?: Order["taxSnapshot"];
  },
): Promise<Order> {
  const suffix = randomUUID();
  const order = await payload.create({
    collection: "orders",
    context: FIXTURE_CONTEXT,
    data: {
      customer: input.customer.id,
      customerSnapshot: { firstName: "مشتری", lastName: "آزمایشی", phone: input.customer.phone, },
      discountAmount: 0,
      finalAmount: input.finalAmount ?? 0,
      idempotencyKey: suffix,
      number: `FIX-${suffix}`,
      paymentDeadline: input.paymentDeadline ?? new Date(Date.now() + 15 * 60_000).toISOString(),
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
      shippingMethodSnapshot: {
        code: "post",
        deliveryEstimate: "۳ روز",
        price: 0,
        title: "پست",
        // Unset by default: the snapshot keeps a null provider, as on orders placed before phase 09.
        ...(input.paymentMode === undefined ? {} : { paymentMode: input.paymentMode, }),
        ...(input.shippingProvider === undefined ? {} : { provider: input.shippingProvider, }),
      },
      status: input.status ?? "pending-payment",
      subtotal: 0,
      taxAmount: 0,
      ...(input.createdAt ? { createdAt: input.createdAt.toISOString(), } : {}),
      ...("taxSnapshot" in input ? { taxSnapshot: input.taxSnapshot, } : {}),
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

/**
 * A custom order of one plain hat (no placements), with a valid configuration snapshot; `awaiting-deposit` with a
 * deadline a day ahead unless the input says otherwise.
 */
export async function createFixtureCustomOrder(
  payload: Payload,
  input: {
    customer: Customer;
    depositAmount?: number;
    depositDeadline?: string;
    orderTotal?: number;
    status?: NonNullable<CustomOrder["status"]>;
  },
): Promise<CustomOrder> {
  const orderTotal = input.orderTotal ?? 1_000_000;

  return payload.create({
    collection: "custom-orders",
    context: FIXTURE_CONTEXT,
    data: {
      configurationSnapshot: {
        appliedTier: null,
        colors: [{
          code: "black",
          fullBolts: false,
          hex: "#000000",
          lineTotal: orderTotal,
          quantity: 1,
          sizes: [{ quantity: 1, sizeId: 1, title: "استاندارد", }],
          title: "مشکی",
        }],
        fabric: { boltLengthCm: 1_000, boltPrice: 0, capacity: 10, id: 1, title: "پارچه آزمایشی", },
        fullBoltDiscountBasisPoints: 0,
        model: { consumptionCm: 100, id: 1, laborPrice: 0, title: "مدل آزمایشی", },
        placements: [],
      },
      adjustmentTotal: 0,
      customer: input.customer.id,
      customerSnapshot: { firstName: "مشتری", lastName: "آزمایشی", phone: input.customer.phone, },
      depositAmount: input.depositAmount ?? orderTotal / 2,
      depositDeadline: input.depositDeadline ?? new Date(Date.now() + 24 * 60 * 60_000).toISOString(),
      depositRateBasisPoints: 5_000,
      goodsTotal: orderTotal,
      idempotencyKey: randomUUID(),
      number: `NXC-${String(randomInt(0, 100_000_000)).padStart(8, "0")}`,
      orderTotal,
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
      status: input.status ?? "awaiting-deposit",
      taxAddedToTotal: 0,
      taxAmount: 0,
      taxSnapshot: null,
      totalQuantity: 1,
    },
    overrideAccess: true,
  });
}

/**
 * A payment of one purpose of the custom order. The payment amount defaults to the deposit; `paidAmount` above zero
 * makes it a `paid` payment.
 */
export async function createFixtureCustomOrderPayment(
  payload: Payload,
  input: {
    amount?: number;
    customOrder: CustomOrder;
    paidAmount?: number;
    purpose: "deposit" | "balance";
  },
): Promise<{ payment: Payment }> {
  const paidAmount = input.paidAmount ?? 0;
  const payment = await payload.create({
    collection: "payments",
    context: FIXTURE_CONTEXT,
    data: {
      amount: input.amount ?? input.customOrder.depositAmount,
      customOrder: input.customOrder.id,
      paidAmount,
      paidAt: paidAmount > 0 ? new Date().toISOString() : null,
      purpose: input.purpose,
      refundedAmount: 0,
      status: paidAmount > 0 ? "paid" : "pending",
      targetType: "custom-order",
    },
    overrideAccess: true,
  });

  return { payment, };
}

/**
 * An SDK `payment-attempts` row on the target's invoice, as the SDK writes it; the invoice is created when missing.
 * The target must owe a positive amount (an order fixture needs a `finalAmount`). `createdAt` backdates the attempt,
 * `methodType` overrides the Zibal snapshot type, and `authority` sets the provider's id (a provider result needs one).
 */
export async function createFixtureSdkAttempt(
  payload: Payload,
  input: {
    authority?: string;
    createdAt?: Date;
    methodType?: string;
    status: NonNullable<PaymentAttempt["status"]>;
    target: InvoiceTarget;
  },
): Promise<PaymentAttempt> {
  const { ensureTargetInvoice } = await import("@/shared/lib");
  const req = await createLocalReq({ context: FIXTURE_CONTEXT, }, payload);
  const { amount, invoiceId, } = await ensureTargetInvoice(req, input.target);
  const money = { amount, unit: "IRT" as const, };

  return payload.create({
    collection: "payment-attempts",
    context: FIXTURE_CONTEXT,
    data: {
      adjustmentAmount: { amount: 0, unit: "IRT", },
      baseAmount: money,
      expiresAt: new Date(Date.now() + 30 * 60_000).toISOString(),
      idempotencyKey: randomUUID(),
      idempotencyScope: randomUUID(),
      invoice: Number(invoiceId),
      methodSnapshot: { adjustmentPercent: 0, title: "زیبال", type: input.methodType ?? "zibal", },
      payableAmount: money,
      status: input.status,
      ...(input.authority ? { authority: input.authority, } : {}),
      ...(input.createdAt ? { createdAt: input.createdAt.toISOString(), } : {}),
    },
    overrideAccess: true,
  });
}

/**
 * A booked capture of the order's payment, `paid` unless `kind` says otherwise. Two calls for one order are two
 * captures of one payment. The order needs a `finalAmount` above 0, because its invoice does.
 */
export async function createFixtureSettlement(
  payload: Payload,
  input: { amount: number; createdAt: Date; kind?: PaymentSettlement["kind"]; order: Order },
): Promise<PaymentSettlement> {
  const { ensureTargetInvoice } = await import("@/shared/lib");
  const req = await createLocalReq({ context: FIXTURE_CONTEXT, }, payload);
  const { invoiceId, paymentId, } = await ensureTargetInvoice(req, {
    orderId: input.order.id,
    purpose: "full",
    targetType: "order",
  });

  return payload.create({
    collection: "payment-settlements",
    context: FIXTURE_CONTEXT,
    data: {
      amount: input.amount,
      attempt: randomUUID(),
      createdAt: input.createdAt.toISOString(),
      invoice: Number(invoiceId),
      kind: input.kind ?? "paid",
      payment: paymentId,
    },
    overrideAccess: true,
  });
}

/** A `paid` payment of the order that captured `paidAmount`. */
export async function createFixturePaidPayment(
  payload: Payload,
  input: { order: Order; paidAmount: number },
): Promise<Payment> {
  return payload.create({
    collection: "payments",
    context: FIXTURE_CONTEXT,
    data: {
      amount: input.order.finalAmount,
      order: input.order.id,
      paidAmount: input.paidAmount,
      paidAt: new Date().toISOString(),
      purpose: "full",
      refundedAmount: 0,
      status: "paid",
      targetType: "order",
    },
    overrideAccess: true,
  });
}

/** A stored staff row, for writes that reference the acting staff user. */
export async function createFixtureStaff(payload: Payload, role: "admin" | "employee"): Promise<Staff> {
  return payload.create({
    collection: "staff",
    context: FIXTURE_CONTEXT,
    data: {
      firstName: "کارمند",
      lastName: "آزمایشی",
      password: randomUUID(),
      role,
      status: "active",
      username: `0912${String(randomInt(0, 10_000_000)).padStart(7, "0")}`,
    },
    overrideAccess: true,
  });
}

/** A staff principal as Payload authentication places it on `req.user`. */
export function fixtureStaffUser(role: "admin" | "employee") {
  return {
    collection: "staff",
    firstName: "کارمند",
    id: randomInt(1, 1_000_000),
    lastName: "آزمایشی",
    role,
    status: "active",
  } as const;
}

/** The `apps/api` service principal as Payload authentication places it on `req.user`. */
export function fixtureServiceUser() {
  return {
    active: true,
    collection: "service-accounts",
    id: randomInt(1, 1_000_000),
    scopes: ["commerce:write"],
  } as const;
}

/** Signed customer assertion headers for a session version, as `apps/api` sends them. */
export async function customerAssertionHeaders(customerId: number, sessionVersion = 1): Promise<Headers> {
  const { cmsEnv } = await import("@/shared/lib");
  const issuedAt = String(Math.floor(Date.now() / 1_000));
  const signature = createHmac("sha256", cmsEnv.customerAssertionSecret)
    .update(`${customerId}:${sessionVersion}:${issuedAt}`)
    .digest("base64url");

  return new Headers({
    "x-customer-id": String(customerId),
    "x-customer-issued-at": issuedAt,
    "x-customer-session-version": String(sessionVersion),
    "x-customer-signature": signature,
  });
}

/** Signed anonymous (guest) assertion headers, as `apps/api` sends them. */
export async function anonymousAssertionHeaders(anonymousSessionId: string): Promise<Headers> {
  const { cmsEnv } = await import("@/shared/lib");
  const issuedAt = String(Math.floor(Date.now() / 1_000));
  const signature = createHmac("sha256", cmsEnv.customerAssertionSecret)
    .update(`anon:${anonymousSessionId}:${issuedAt}`)
    .digest("base64url");

  return new Headers({
    "x-anonymous-session-id": anonymousSessionId,
    "x-anonymous-signature": signature,
    "x-customer-issued-at": issuedAt,
  });
}

/** Signed customer and anonymous assertion headers together, as `apps/api` sends them for a cart merge. */
export async function cartMergeAssertionHeaders(
  customerId: number,
  anonymousSessionId: string,
  sessionVersion = 1,
): Promise<Headers> {
  const { cmsEnv } = await import("@/shared/lib");
  const headers = await customerAssertionHeaders(customerId, sessionVersion);
  const issuedAt = headers.get("x-customer-issued-at") ?? "";

  headers.set("x-anonymous-session-id", anonymousSessionId);
  headers.set(
    "x-anonymous-signature",
    createHmac("sha256", cmsEnv.customerAssertionSecret).update(`anon:${anonymousSessionId}:${issuedAt}`)
      .digest("base64url"),
  );

  return headers;
}

type ErrorDefinitions = Record<string, { message: string; status: number }>;

/**
 * The defined-error factories a handler receives for an operation that declares `definitions`.
 * A factory keeps the `data` an operation declares for its code (e.g. the `createAttempt` CONFLICT reason).
 */
function errorFactories<Definitions extends ErrorDefinitions>(definitions: Definitions) {
  return Object.fromEntries(
    Object.entries(definitions).map(([code, definition]) => [
      code,
      (options?: { cause?: unknown; data?: unknown }) => new CMSOperationError({
        cause: options?.cause,
        code,
        data: options?.data,
        defined: true,
        message: definition.message,
        status: definition.status,
      }),
    ]),
  ) as {
    [TCode in Extract<keyof Definitions, string>]: (options?: { cause?: unknown; data?: unknown }) => CMSOperationError<TCode, never, true>
  };
}

export const fixtureOperationErrors = errorFactories(commerceOperationErrors);

export const fixturePlaceOrderErrors = errorFactories(cmsOperations.checkout.placeOrder.errors);
