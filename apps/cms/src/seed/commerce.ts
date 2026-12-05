import { quoteVariantPricing } from "@repo/schema";
import { match, P } from "ts-pattern";

import type {
  Address,
  Customer,
  Discount,
  Order,
  OrderItem,
  Payment,
  Product,
  ProductVariant,
  ShippingMethod,
} from "../generated/payload-types";
import type { SeedCatalog } from "./catalog";
import type { SeedPrincipals } from "./principals";
import type { SeedRuntime } from "./seed-helpers";

import {
  recordSeedAction,
  requiredSeedValue,
  SEED_CONTEXT,
  upsert
} from "./seed-helpers";

const addresses = [
  {
    addressLine: "خیابان ولیعصر، بالاتر از میدان ونک، کوچه سرو",
    city: "تهران",
    label: "خانه",
    phone: "+989130000001",
    plaque: "۲۴",
    postalCode: "1435874612",
    province: "تهران",
    unit: "۵",
  },
  {
    addressLine: "بلوار سجاد، خیابان بهارستان، کوچه یاس",
    city: "مشهد",
    label: "دفتر کار",
    phone: "+989120000011",
    plaque: "۱۱",
    postalCode: "9186743521",
    province: "خراسان رضوی",
    unit: "۲",
  },
  {
    addressLine: "بلوار چمران، خیابان نیایش، کوچه نارنج",
    city: "شیراز",
    label: "خانه",
    phone: "+989350000021",
    plaque: "۷",
    postalCode: "7184632951",
    province: "فارس",
    unit: null,
  },
  {
    addressLine: "چهارباغ بالا، خیابان توحید، کوچه سپیدار",
    city: "اصفهان",
    label: "فروشگاه",
    phone: "+989150000031",
    plaque: "۳۲",
    postalCode: "8165742391",
    province: "اصفهان",
    unit: "۱",
  },
] as const;

type OrderScenario = {
  discountCode?: string
  number: string
  phone: string
  productSlug: string
  quantity: number
  shippingCode: string
  status: "cancelled" | "delivered" | "pending-payment" | "processing"
};

function getOrderScenarios(productSlugs: string[]): readonly OrderScenario[] {
  return [
    {
      discountCode: "welcome10",
      number: "KBX-SEED-1001",
      phone: "+989130000001",
      productSlug: requiredSeedValue(productSlugs[0], "a seeded product"),
      quantity: 6,
      shippingCode: "post",
      status: "delivered" as const,
    },
    {
      number: "KBX-SEED-1002",
      phone: "+989120000011",
      productSlug: productSlugs[1] ?? requiredSeedValue(productSlugs[0], "a seeded product"),
      quantity: 6,
      shippingCode: "tipax",
      status: "processing" as const,
    },
    {
      number: "KBX-SEED-1003",
      phone: "+989350000021",
      productSlug: productSlugs[2] ?? requiredSeedValue(productSlugs[0], "a seeded product"),
      quantity: 12,
      shippingCode: "post",
      status: "pending-payment" as const,
    },
    {
      number: "KBX-SEED-1004",
      phone: "+989150000031",
      productSlug: productSlugs[3] ?? requiredSeedValue(productSlugs[0], "a seeded product"),
      quantity: 3,
      shippingCode: "courier",
      status: "cancelled" as const,
    },
  ];
}

export async function seedCommerce(
  runtime: SeedRuntime,
  principals: SeedPrincipals,
  catalog: SeedCatalog,
): Promise<void> {
  const addressByPhone = await seedAddresses(runtime, principals.customersByPhone);
  const shippingByCode = await seedShipping(runtime);
  const discountsByCode = await seedDiscounts(runtime, catalog);
  await seedCartsAndWishlist(runtime, principals.customersByPhone, catalog);

  const orderResults: {
    customer: Customer
    item: OrderItem
    order: Order
    payment: Payment
    product: Product
  }[] = [];
  const productSlugs = [...catalog.productsBySlug.keys()];
  const scenarios = getOrderScenarios(productSlugs);

  for (const scenario of scenarios) {
    const customer = required(principals.customersByPhone, scenario.phone);
    const address = required(addressByPhone, scenario.phone);
    const product = required(catalog.productsBySlug, scenario.productSlug);
    const variant = required(catalog.variantsByProductSlug, scenario.productSlug)[0];
    const shipping = required(shippingByCode, scenario.shippingCode);

    if (!variant) throw new Error(`Product variant not found: ${scenario.productSlug}`);
    const discount = scenario.discountCode
      ? required(discountsByCode, scenario.discountCode)
      : null;
    orderResults.push(await seedOrderScenario(
      runtime,
      { address, customer, discount, product, shipping, variant, ...scenario, },
    ));
  }

  const delivered = orderResults[0];
  const processing = orderResults[1];

  if (!delivered || !processing) throw new Error("Seed order scenarios are incomplete.");
  await seedRefund(runtime, delivered.payment);
  await seedReviews(runtime, delivered, processing);
  await seedInquiries(runtime);
}

async function seedAddresses(
  runtime: SeedRuntime,
  customers: Map<string, Customer>,
): Promise<Map<string, Address>> {
  const result = new Map<string, Address>();

  for (const row of addresses) {
    const customer = required(customers, row.phone);
    const address = await upsert(
      runtime,
      "addresses",
      {
        and: [
          { customer: { equals: customer.id, }, },
          { label: { equals: row.label, }, },
        ],
      },
      {
        addressLine: row.addressLine,
        city: row.city,
        customer: customer.id,
        isDefault: true,
        label: row.label,
        plaque: row.plaque,
        postalCode: row.postalCode,
        province: row.province,
        recipientFirstName: customer.firstName ?? "مشتری",
        recipientLastName: customer.lastName ?? "کلاهت‌باکس",
        recipientPhone: customer.phone,
        unit: row.unit,
      },
    );
    result.set(row.phone, address);
  }

  return result;
}

async function seedShipping(
  runtime: SeedRuntime,
): Promise<Map<string, ShippingMethod>> {
  const rows = [
    {
      code: "courier",
      paymentMode: "prepaid",
      provider: "courier",
      deliveryEstimate: "تحویل همان روز در محدوده شهر",
      freeAbove: 3_500_000,
      price: 120_000,
      sortOrder: 0,
      title: "پیک درون‌شهری",
    },
    {
      code: "post",
      paymentMode: "prepaid",
      provider: "post",
      deliveryEstimate: "۲ تا ۴ روز کاری",
      freeAbove: 2_500_000,
      price: 89_000,
      sortOrder: 1,
      title: "پست پیشتاز",
    },
    {
      code: "tipax",
      paymentMode: "prepaid",
      provider: "tipax",
      deliveryEstimate: "۱ تا ۳ روز کاری",
      freeAbove: 4_000_000,
      price: 145_000,
      sortOrder: 2,
      title: "تیپاکس",
    },
  ] as const;
  const result = new Map<string, ShippingMethod>();

  for (const row of rows) {
    const shipping = await upsert(
      runtime,
      "shipping-methods",
      { code: { equals: row.code, }, },
      { active: true, ...row, },
    );
    result.set(row.code, shipping);
  }

  await seedInactiveShipping(runtime);

  return result;
}

// Created only when the code is missing, so an admin's price and switch survive later seed runs.
async function seedInactiveShipping(runtime: SeedRuntime): Promise<void> {
  const rows = [
    {
      code: "freight",
      deliveryEstimate: "۳ تا ۷ روز کاری",
      paymentMode: "pay-on-delivery",
      provider: "freight",
      sortOrder: 3,
      title: "باربری",
    },
    {
      code: "pickup",
      deliveryEstimate: "پس از هماهنگی تلفنی",
      paymentMode: "prepaid",
      provider: "pickup",
      sortOrder: 4,
      title: "تحویل حضوری",
    },
  ] as const;

  for (const row of rows) {
    const existing = await runtime.payload.find({
      collection: "shipping-methods",
      depth: 0,
      limit: 1,
      overrideAccess: true,
      where: { code: { equals: row.code, }, },
    });

    if (existing.docs[0]) continue;

    await runtime.payload.create({
      collection: "shipping-methods",
      context: SEED_CONTEXT,
      data: { active: false, price: 0, ...row, },
      overrideAccess: true,
      user: runtime.admin,
    });
    recordSeedAction(runtime.summary, "shipping-methods", "created");
  }
}

async function seedDiscounts(
  runtime: SeedRuntime,
  catalog: SeedCatalog,
): Promise<Map<string, Discount>> {
  const rows = [
    {
      active: true,
      basisPoints: 1_000,
      code: "welcome10",
      endsAt: "2027-12-29T20:30:00.000Z",
      fixedAmount: null,
      kind: "percentage" as const,
      maxDiscount: 500_000,
      minSubtotal: 500_000,
      perCustomerLimit: 1,
      scope: "all" as const,
      startsAt: "2026-01-01T00:00:00.000Z",
      usageLimit: 1_000,
    },
    {
      active: false,
      basisPoints: null,
      code: "blackcap200",
      endsAt: "2027-12-29T20:30:00.000Z",
      fixedAmount: 200_000,
      kind: "fixed" as const,
      maxDiscount: null,
      minSubtotal: 1_000_000,
      perCustomerLimit: 2,
      scope: "products" as const,
      startsAt: "2026-01-01T00:00:00.000Z",
      usageLimit: 300,
    },
    {
      active: false,
      basisPoints: 1_500,
      code: "summer15",
      endsAt: "2027-12-29T20:30:00.000Z",
      fixedAmount: null,
      kind: "percentage" as const,
      maxDiscount: 800_000,
      minSubtotal: 750_000,
      perCustomerLimit: 3,
      scope: "categories" as const,
      startsAt: "2026-01-01T00:00:00.000Z",
      usageLimit: 500,
    },
    {
      active: false,
      basisPoints: null,
      code: "campaign-ended",
      endsAt: "2026-02-01T00:00:00.000Z",
      fixedAmount: 100_000,
      kind: "fixed" as const,
      maxDiscount: null,
      minSubtotal: 400_000,
      perCustomerLimit: 1,
      scope: "all" as const,
      startsAt: "2026-01-01T00:00:00.000Z",
      usageLimit: 100,
    },
  ] as const;
  const discounts = new Map<string, Discount>();

  for (const row of rows) {
    const discount = await upsert(
      runtime,
      "discounts",
      { code: { equals: row.code, }, },
      row,
    );
    discounts.set(row.code, discount);
  }

  const productSlugs = [...catalog.productsBySlug.keys()];
  const productDiscount = required(discounts, "blackcap200");
  const product = required(catalog.productsBySlug, requiredSeedValue(productSlugs[0], "a seeded product"));
  await upsert(
    runtime,
    "discount-products",
    {
      and: [
        { discount: { equals: productDiscount.id, }, },
        { product: { equals: product.id, }, },
      ],
    },
    { discount: productDiscount.id, product: product.id, },
  );
  await activateDiscount(runtime, productDiscount);

  const categoryDiscount = required(discounts, "summer15");
  const firstCategory = requiredSeedValue([...catalog.categoriesByTitle.values()][0], "a seeded category");
  await upsert(
    runtime,
    "discount-categories",
    {
      and: [
        { discount: { equals: categoryDiscount.id, }, },
        { category: { equals: firstCategory.id, }, },
      ],
    },
    { category: firstCategory.id, discount: categoryDiscount.id, },
  );
  await activateDiscount(runtime, categoryDiscount);

  return discounts;
}

async function activateDiscount(
  runtime: SeedRuntime,
  discount: Discount,
): Promise<void> {
  await runtime.payload.update({
    collection: "discounts",
    context: { seed: true, },
    data: { active: true, },
    id: discount.id,
    overrideAccess: true,
    user: runtime.admin,
  });
}

async function seedCartsAndWishlist(
  runtime: SeedRuntime,
  customers: Map<string, Customer>,
  catalog: SeedCatalog,
): Promise<void> {
  const productSlugs = [...catalog.productsBySlug.keys()];
  const rows = [
    { phone: "+989130000001", productSlug: requiredSeedValue(productSlugs[0], "a seeded product"), quantity: 2, status: "active" as const, },
    { phone: "+989120000011", productSlug: productSlugs[1] ?? requiredSeedValue(productSlugs[0], "a seeded product"), quantity: 3, status: "abandoned" as const, },
    { phone: "+989350000021", productSlug: productSlugs[2] ?? requiredSeedValue(productSlugs[0], "a seeded product"), quantity: 12, status: "converted" as const, },
  ];

  for (const row of rows) {
    const customer = required(customers, row.phone);
    const cart = await upsert(
      runtime,
      "carts",
      {
        and: [
          { customer: { equals: customer.id, }, },
          { status: { equals: row.status, }, },
        ],
      },
      { customer: customer.id, status: row.status, },
    );
    const variant = required(catalog.variantsByProductSlug, row.productSlug)[0];

    if (!variant) throw new Error(`Cart variant not found: ${row.productSlug}`);
    await upsert(
      runtime,
      "cart-items",
      {
        and: [
          { cart: { equals: cart.id, }, },
          { variant: { equals: variant.id, }, },
        ],
      },
      { cart: cart.id, quantity: row.quantity, variant: variant.id, },
    );
  }

  for (const [index, customer] of [...customers.values()].entries()) {
    const product = [...catalog.productsBySlug.values()][index + 4];

    if (!product) throw new Error("Wishlist seed product was not found.");
    await upsert(
      runtime,
      "wishlist-items",
      {
        and: [
          { customer: { equals: customer.id, }, },
          { product: { equals: product.id, }, },
        ],
      },
      { customer: customer.id, product: product.id, },
    );
  }
}

async function seedOrderScenario(
  runtime: SeedRuntime,
  input: {
    address: Address
    customer: Customer
    discount: Discount | null
    number: string
    product: Product
    productSlug: string
    quantity: number
    shipping: ShippingMethod
    status: "cancelled" | "delivered" | "pending-payment" | "processing"
    variant: ProductVariant
  },
) {
  const quote = quoteVariantPricing([{
    baseUnitPrice: input.variant.price,
    pricingTiers: input.variant.pricingTiers ?? [],
    quantity: input.quantity,
    variantId: input.variant.id,
  }]).lineQuotes[0];

  if (!quote) throw new Error(`Price quote failed: ${input.number}`);
  const discountAmount = input.discount?.code === "welcome10"
    ? Math.floor(quote.lineTotal * 1_000 / 10_000)
    : 0;
  const shippingAmount = input.shipping.freeAbove !== null
    && input.shipping.freeAbove !== undefined
    && quote.lineTotal >= input.shipping.freeAbove
    ? 0
    : input.shipping.price;
  const finalAmount = quote.lineTotal - discountAmount + shippingAmount;
  const order = await upsert(
    runtime,
    "orders",
    { number: { equals: input.number, }, },
    {
      customer: input.customer.id,
      customerSnapshot: {
        firstName: input.customer.firstName ?? "مشتری",
        lastName: input.customer.lastName ?? "کلاهت‌باکس",
        phone: input.customer.phone,
      },
      discountAmount,
      discountSnapshot: input.discount
        ? {
          amount: discountAmount,
          code: input.discount.code,
          eligibleSubtotal: quote.lineTotal,
          kind: input.discount.kind ?? "percentage",
          scope: input.discount.scope,
          value: input.discount.basisPoints ?? input.discount.fixedAmount ?? 1,
        }
        : null,
      finalAmount,
      idempotencyKey: `seed:${input.number}`,
      number: input.number,
      paymentDeadline: "2030-09-01T12:00:00.000Z",
      shippingAddressSnapshot: {
        addressLine: input.address.addressLine,
        city: input.address.city,
        plaque: input.address.plaque,
        postalCode: input.address.postalCode,
        province: input.address.province,
        recipientFirstName: input.address.recipientFirstName,
        recipientLastName: input.address.recipientLastName,
        recipientPhone: input.address.recipientPhone,
        unit: input.address.unit ?? null,
      },
      shippingAmount,
      shippingMethodSnapshot: {
        code: input.shipping.code,
        deliveryEstimate: input.shipping.deliveryEstimate,
        freeAbove: input.shipping.freeAbove ?? null,
        price: shippingAmount,
        title: input.shipping.title,
      },
      status: input.status,
      stockReleasedAt: input.status === "cancelled" ? "2026-08-27T10:30:00.000Z" : null,
      subtotal: quote.lineTotal,
      taxAmount: 0,
    },
  );

  const item = await upsert(
    runtime,
    "order-items",
    {
      and: [
        { order: { equals: order.id, }, },
        { product: { equals: input.product.id, }, },
      ],
    },
    {
      lineTotal: quote.lineTotal,
      order: order.id,
      pricingSnapshot: {
        baseUnitPrice: quote.baseUnitPrice,
        discountBasisPoints: quote.appliedTier?.discountBasisPoints ?? null,
        effectiveUnitPrice: quote.effectiveUnitPrice,
        minimumQuantity: quote.appliedTier?.minimumQuantity ?? null,
        source: quote.pricingSource,
      },
      product: input.product.id,
      productSnapshot: {
        productId: String(input.product.id),
        sku: input.variant.sku,
        slug: input.product.slug,
        title: input.product.title,
        variantId: String(input.variant.id),
        variantTitle: input.variant.title,
      },
      quantity: input.quantity,
      unitPrice: quote.effectiveUnitPrice,
      variant: input.variant.id,
    },
  );

  for (const event of orderEvents(input.status)) {
    await upsert(
      runtime,
      "order-events",
      {
        and: [
          { order: { equals: order.id, }, },
          { type: { equals: event, }, },
        ],
      },
      {
        actorId: event === "placed" ? String(input.customer.id) : "seed-system",
        actorName: event === "placed"
          ? `${input.customer.firstName} ${input.customer.lastName}`.trim()
          : "سامانه فروشگاه",
        actorType: event === "placed" ? "customer" : "system",
        metadata: { seed: true, },
        order: order.id,
        type: event,
      },
    );
  }

  if (input.discount) {
    await upsert(
      runtime,
      "discount-redemptions",
      {
        and: [
          { discount: { equals: input.discount.id, }, },
          { order: { equals: order.id, }, },
        ],
      },
      {
        amount: discountAmount,
        customer: input.customer.id,
        discount: input.discount.id,
        order: order.id,
      },
    );
  }

  const payment = await seedPayment(runtime, order, input.status, finalAmount);
  await seedNotification(runtime, input.customer, order, input.status);
  await seedOutbox(runtime, order, payment, input.status);

  return { customer: input.customer, item, order, payment, product: input.product, };
}

type SeedOrderEvent = "cancelled" | "delivered" | "paid" | "placed" | "processing" | "shipped";

function orderEvents(status: OrderScenario["status"]): SeedOrderEvent[] {
  return match<OrderScenario["status"], SeedOrderEvent[]>(status)
    .with("pending-payment", () => ["placed"])
    .with("cancelled", () => ["placed", "cancelled"])
    .with("processing", () => ["placed", "paid", "processing"])
    .with("delivered", () => ["placed", "paid", "processing", "shipped", "delivered"])
    .exhaustive();
}

async function seedPayment(
  runtime: SeedRuntime,
  order: Order,
  status: OrderScenario["status"],
  amount: number,
): Promise<Payment> {
  const paymentStatus = match(status)
    .with(P.union("delivered", "processing"), () => "paid" as const)
    .with("cancelled", () => "failed" as const)
    .with("pending-payment", () => "pending" as const)
    .exhaustive();
  const attemptStatus = match(status)
    .with(P.union("delivered", "processing"), () => "verified" as const)
    .with("cancelled", () => "failed" as const)
    .with("pending-payment", () => "redirected" as const)
    .exhaustive();
  const succeeded = paymentStatus === "paid";
  const failed = paymentStatus === "failed";
  const payment = await upsert(
    runtime,
    "payments",
    { order: { equals: order.id, }, },
    {
      amount,
      order: order.id,
      paidAmount: succeeded ? amount : 0,
      paidAt: succeeded ? "2026-08-26T10:05:00.000Z" : null,
      refundedAmount: 0,
      status: paymentStatus,
    },
  );
  const attempt = await upsert(
    runtime,
    "payment-attempts",
    {
      and: [
        { payment: { equals: payment.id, }, },
        { idempotencyKey: { equals: `seed:payment:${order.number}`, }, },
      ],
    },
    {
      amount,
      authority: `SEED-AUTH-${order.number}`,
      expiresAt: "2030-09-01T12:00:00.000Z",
      idempotencyKey: `seed:payment:${order.number}`,
      payment: payment.id,
      provider: "zibal",
      status: attemptStatus,
    },
  );

  if (succeeded || failed) {
    await upsert(
      runtime,
      "payment-verifications",
      {
        and: [
          { provider: { equals: "zibal", }, },
          { providerReference: { equals: `SEED-REF-${order.number}`, }, },
        ],
      },
      {
        attempt: attempt.id,
        outcome: succeeded ? "succeeded" : "failed",
        provider: "zibal",
        providerData: {
          amount,
          message: succeeded ? "تراکنش نمونه موفق" : "تراکنش نمونه ناموفق",
          seed: true,
        },
        providerReference: `SEED-REF-${order.number}`,
        receivedAt: "2026-08-26T10:05:10.000Z",
      },
    );
  }

  return payment;
}

async function seedRefund(runtime: SeedRuntime, payment: Payment): Promise<void> {
  const amount = 50_000;
  await upsert(
    runtime,
    "payment-refunds",
    { providerReference: { equals: "SEED-REFUND-1001", }, },
    {
      amount,
      cause: "other",
      payment: payment.id,
      providerReference: "SEED-REFUND-1001",
      reason: "بازپرداخت بخشی از هزینه ارسال در سناریوی نمونه",
      status: "paid",
      transferredAt: "2026-08-29T11:00:00.000Z",
    },
  );
  await runtime.payload.update({
    collection: "payments",
    context: { seed: true, },
    data: { refundedAmount: amount, status: "partially-refunded", },
    id: payment.id,
    overrideAccess: true,
    user: runtime.admin,
  });
}

async function seedReviews(
  runtime: SeedRuntime,
  delivered: { customer: Customer; item: OrderItem; product: Product },
  processing: { customer: Customer; item: OrderItem; product: Product },
): Promise<void> {
  await upsert(
    runtime,
    "reviews",
    {
      and: [
        { customer: { equals: delivered.customer.id, }, },
        { product: { equals: delivered.product.id, }, },
      ],
    },
    {
      body: "دوخت تمیز بود و فرم کلاه بعد از چند بار استفاده همچنان خوب مانده است. بسته‌بندی و زمان ارسال هم مناسب بود.",
      customer: delivered.customer.id,
      moderatedAt: "2026-08-30T09:00:00.000Z",
      moderatedBy: runtime.admin.id,
      orderItem: delivered.item.id,
      product: delivered.product.id,
      rating: 5,
      status: "approved",
      title: "کیفیت بهتر از انتظار",
      verifiedPurchase: true,
    },
  );
  await upsert(
    runtime,
    "reviews",
    {
      and: [
        { customer: { equals: processing.customer.id, }, },
        { product: { equals: processing.product.id, }, },
      ],
    },
    {
      body: "رنگ محصول با تصویر هماهنگ بود و راهنمای انتخاب تعداد به تصمیم‌گیری کمک کرد.",
      customer: processing.customer.id,
      moderatedAt: null,
      moderatedBy: null,
      orderItem: processing.item.id,
      product: processing.product.id,
      rating: 4,
      status: "pending",
      title: "خرید رضایت‌بخش",
      verifiedPurchase: true,
    },
  );
}

async function seedNotification(
  runtime: SeedRuntime,
  customer: Customer,
  order: Order,
  status: OrderScenario["status"],
): Promise<void> {
  const { title, type } = match(status)
    .with("delivered", () => ({
      title: "سفارش تحویل شد",
      type: "order-delivered" as const,
    }))
    .with("processing", () => ({
      title: "سفارش در حال آماده‌سازی است",
      type: "order-processing" as const,
    }))
    .with("cancelled", () => ({
      title: "سفارش لغو شد",
      type: "order-cancelled" as const,
    }))
    .with("pending-payment", () => ({
      title: "سفارش با موفقیت ثبت شد",
      type: "order-placed" as const,
    }))
    .exhaustive();
  const notification = await upsert(
    runtime,
    "notifications",
    { eventKey: { equals: `seed:notification:${order.number}:${type}`, }, },
    {
      actionUrl: `/profile/orders/${order.id}`,
      body: `${title}. شماره سفارش: ${order.number}`,
      customer: customer.id,
      eventKey: `seed:notification:${order.number}:${type}`,
      metadata: { orderNumber: order.number, seed: true, },
      order: order.id,
      readAt: status === "delivered" ? "2026-08-30T12:00:00.000Z" : null,
      title,
      type,
    },
  );
  const sent = status !== "cancelled";
  await upsert(
    runtime,
    "notification-deliveries",
    { idempotencyKey: { equals: `seed:delivery:${notification.id}`, }, },
    {
      attempts: sent ? 1 : 5,
      channel: "sms",
      claimedAt: "2026-08-26T10:10:00.000Z",
      claimedBy: "seed-worker",
      failedAt: sent ? null : "2026-08-26T10:12:00.000Z",
      idempotencyKey: `seed:delivery:${notification.id}`,
      lastError: sent ? null : "خطای نمونه ارائه‌دهنده پیامک",
      nextAttemptAt: null,
      notification: notification.id,
      provider: "seed-sms",
      providerReference: sent ? `SEED-SMS-${notification.id}` : null,
      recipient: customer.phone,
      sentAt: sent ? "2026-08-26T10:10:30.000Z" : null,
      status: sent ? "sent" : "failed",
    },
  );
}

async function seedOutbox(
  runtime: SeedRuntime,
  order: Order,
  payment: Payment,
  status: OrderScenario["status"],
): Promise<void> {
  const type = match(status)
    .with("delivered", () => "order.delivered" as const)
    .with("processing", () => "order.processing" as const)
    .with("cancelled", () => "order.cancelled" as const)
    .with("pending-payment", () => "order.placed" as const)
    .exhaustive();
  await upsert(
    runtime,
    "outbox-events",
    {
      and: [
        { type: { equals: type, }, },
        { aggregateId: { equals: String(order.id), }, },
      ],
    },
    {
      aggregate: "order",
      aggregateId: String(order.id),
      attempts: 1,
      claimedAt: "2026-08-26T10:06:00.000Z",
      claimedBy: "seed-worker",
      deliveredAt: "2026-08-26T10:06:01.000Z",
      lastError: null,
      nextAttemptAt: "2026-08-26T10:06:00.000Z",
      payload: { orderId: order.id, },
      status: "delivered",
      type,
    },
  );
  if (status === "delivered" || status === "processing") {
    await upsert(
      runtime,
      "outbox-events",
      {
        and: [
          { type: { equals: "payment.verified", }, },
          { aggregateId: { equals: String(payment.id), }, },
        ],
      },
      {
        aggregate: "payment",
        aggregateId: String(payment.id),
        attempts: 1,
        claimedAt: "2026-08-26T10:06:00.000Z",
        claimedBy: "seed-worker",
        deliveredAt: "2026-08-26T10:06:01.000Z",
        lastError: null,
        nextAttemptAt: "2026-08-26T10:06:00.000Z",
        payload: { orderId: order.id, paymentId: payment.id, succeeded: true, },
        status: "delivered",
        type: "payment.verified",
      },
    );
  }
}

async function seedInquiries(runtime: SeedRuntime): Promise<void> {
  const rows = [
    {
      businessName: null,
      city: null,
      email: "maryam@example.com",
      fullName: "مریم رضایی",
      kind: "contact" as const,
      message: "برای سفارش سازمانی، زمان آماده‌سازی و نحوه محاسبه قیمت تعدادی را توضیح می‌دهید؟",
      monthlyCapacity: null,
      phone: "09130000001",
      productCategories: null,
      status: "new" as const,
      subject: "پرسش درباره سفارش تعدادی",
      website: null,
    },
    {
      businessName: "تولیدی پوشاک سپیدار",
      city: "تهران",
      email: "sales@example.com",
      fullName: "رضا احمدی",
      kind: "supplier" as const,
      message: "برای عرضه مدل‌های کتان و بافت با کنترل کیفیت ثابت آماده همکاری هستیم.",
      monthlyCapacity: "حدود ۵۰۰۰ عدد",
      phone: "09120000041",
      productCategories: "کلاه کپ کتان، کلاه بافت و ملزومات تولید",
      status: "in-review" as const,
      subject: null,
      website: "https://example.com/catalog",
    },
    {
      businessName: null,
      city: null,
      email: "ali@example.com",
      fullName: "علی محمدی",
      kind: "contact" as const,
      message: "بسته به‌موقع رسید و پرسشم درباره فاکتور سفارش توسط پشتیبانی پاسخ داده شد.",
      monthlyCapacity: null,
      phone: "09120000011",
      productCategories: null,
      status: "resolved" as const,
      subject: "درخواست فاکتور",
      website: null,
    },
  ];

  for (const row of rows) {
    await upsert(
      runtime,
      "inquiries",
      {
        and: [
          { kind: { equals: row.kind, }, },
          { phone: { equals: row.phone, }, },
          { fullName: { equals: row.fullName, }, },
        ],
      },
      row,
    );
  }
}

function required<Key, Value>(map: Map<Key, Value>, key: Key): Value {
  const value = map.get(key);

  if (!value) throw new Error(`Seed dependency was not found: ${String(key)}`);

  return value;
}
