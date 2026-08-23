import assert from "node:assert/strict";
import { createHmac, randomInt, randomUUID } from "node:crypto";
import test from "node:test";

import { drizzle } from "@payloadcms/db-postgres/drizzle/node-postgres";
import { Client } from "pg";

import { up as baselineUp } from "../../migrations/20260727_144727_commerce_baseline";
import { up as hardeningUp } from "../../migrations/20260822_153941_commerce_hardening";
import { up as tierPricingUp } from "../../migrations/20260822_164423_tier_pricing";
import { up as discountEligibilityUp } from "../../migrations/20260822_180000_discount_eligibility";
import { up as notificationsUp } from "../../migrations/20260823_090000_notifications";

import type { Payload, PayloadRequest } from "payload";

// eslint-disable-next-line turbo/no-undeclared-env-vars
const databaseUrl = process.env.TEST_DATABASE_URL;

type PoolClient = { release?: () => void };
type PayloadPool = {
  _clients?: PoolClient[]
  _idle?: Array<{ client: PoolClient }>
  end?: () => Promise<void>
};

async function closePayload(payload: Payload): Promise<void> {
  assert.deepEqual(Object.keys(payload.db.sessions ?? {}), []);
  const pool = (payload.db as typeof payload.db & { pool?: PayloadPool }).pool;
  if (pool) {
    const idle = new Set(pool._idle?.map(({ client, }) => client) ?? []);
    for (const client of pool._clients ?? []) {
      if (!idle.has(client)) client.release?.();
    }
    await pool.end?.();
  }
  await payload.destroy();
}

async function adminRequest(payload: Payload): Promise<PayloadRequest> {
  const { createLocalReq, } = await import("payload");
  return createLocalReq({
    user: {
      collection: "staff",
      id: 999_999_997,
      role: "admin",
      status: "active",
    } as never,
  }, payload);
}

async function customerRequest(payload: Payload, customerId: number): Promise<PayloadRequest> {
  const req = await adminRequest(payload);
  const issuedAt = String(Math.floor(Date.now() / 1_000));
  const { cmsEnv, } = await import("../../lib/env");
  const signature = createHmac("sha256", cmsEnv.customerAssertionSecret)
    .update(`${customerId}:${issuedAt}`)
    .digest("base64url");
  req.headers.set("x-customer-id", String(customerId));
  req.headers.set("x-customer-issued-at", issuedAt);
  req.headers.set("x-customer-signature", signature);
  return req;
}

const errors = {
  CONFLICT: ({ cause, }: { cause?: unknown } = {}) => Object.assign(new Error("CONFLICT"), { cause, }),
  FORBIDDEN: ({ cause, }: { cause?: unknown } = {}) => Object.assign(new Error("FORBIDDEN"), { cause, }),
  NOT_FOUND: ({ cause, }: { cause?: unknown } = {}) => Object.assign(new Error("NOT_FOUND"), { cause, }),
};

async function createCustomerCheckout(payload: Payload, req: PayloadRequest, variantId: number) {
  const customer = await payload.create({
    collection: "customers",
    data: {
      firstName: "تست",
      lastName: "تخفیف",
      phone: `+989${randomInt(100_000_000, 1_000_000_000)}`,
      status: "active",
    },
    overrideAccess: false,
    req,
    user: req.user,
  });
  const address = await payload.create({
    collection: "addresses",
    data: {
      addressLine: "خیابان تست",
      city: "تهران",
      customer: customer.id,
      isDefault: true,
      plaque: "۱",
      postalCode: "1234567890",
      province: "تهران",
      recipientFirstName: "تست",
      recipientLastName: "تخفیف",
      recipientPhone: customer.phone,
      unit: null,
    },
    overrideAccess: false,
    req,
    user: req.user,
  });
  const cart = await payload.create({
    collection: "carts",
    data: { customer: customer.id, status: "active", },
    overrideAccess: false,
    req,
    user: req.user,
  });
  await payload.create({
    collection: "cart-items",
    data: { cart: cart.id, quantity: 2, variant: variantId, },
    overrideAccess: false,
    req,
    user: req.user,
  });
  return { address, cart, customer, };
}

test("cart, checkout and order share discount facts with concurrent usage and rollback safety", {
  skip: databaseUrl ? false : "TEST_DATABASE_URL is not configured",
  timeout: 60_000,
}, async () => {
  assert.ok(databaseUrl);
  const sourceUrl = new URL(databaseUrl);
  const maintenanceUrl = new URL(sourceUrl);
  maintenanceUrl.pathname = "/postgres";
  const databaseName = `nexload_discount_checkout_${randomUUID().replaceAll("-", "")}`;
  const admin = new Client({ connectionString: maintenanceUrl.toString(), });
  await admin.connect();
  let payload: Payload | null = null;
  let created = false;
  try {
    await admin.query(`CREATE DATABASE "${databaseName}"`);
    created = true;
    const testUrl = new URL(sourceUrl);
    testUrl.pathname = `/${databaseName}`;
    const migrationClient = new Client({ connectionString: testUrl.toString(), });
    await migrationClient.connect();
    try {
      const db = drizzle(migrationClient);
      await baselineUp({ db, } as never);
      await hardeningUp({ db, } as never);
      await tierPricingUp({ db, } as never);
      await discountEligibilityUp({ db, } as never);
      await notificationsUp({ db, } as never);
    } finally {
      await migrationClient.end();
    }

    // eslint-disable-next-line turbo/no-undeclared-env-vars
    process.env.DATABASE_URL = testUrl.toString();
    (process.env as Record<string, string | undefined>).NODE_ENV = "test";
    const { getPayload, } = await import("payload");
    const { default: config, } = await import("../../payload.config");
    const resolvedConfig = await config;
    payload = await getPayload({
      config: Promise.resolve({
        ...resolvedConfig,
        admin: {
          ...resolvedConfig.admin,
          importMap: { ...resolvedConfig.admin.importMap, autoGenerate: false, },
        },
        jobs: { ...resolvedConfig.jobs, autoRun: [], },
        telemetry: false,
        typescript: { ...resolvedConfig.typescript, autoGenerate: false, },
      }),
    });
    const req = await adminRequest(payload);
    const unique = randomUUID();
    const product = await payload.create({
      collection: "products",
      data: { slug: `discount-${unique}`, slugLock: true, status: "draft", title: "تخفیف", },
      overrideAccess: false,
      req,
      user: req.user,
    });
    const variant = await payload.create({
      collection: "product-variants",
      data: {
        active: true,
        price: 100,
        product: product.id,
        sku: `DISCOUNT-${unique}`,
        stockQuantity: 100,
        title: "پیش‌فرض",
      },
      overrideAccess: false,
      req,
      user: req.user,
    });
    const shipping = await payload.create({
      collection: "shipping-methods",
      data: {
        active: true,
        code: `discount-${unique}`,
        deliveryEstimate: "یک روز",
        freeAbove: null,
        price: 30,
        sortOrder: 0,
        title: "ارسال تست",
      },
      overrideAccess: false,
      req,
      user: req.user,
    });
    await payload.updateGlobal({
      data: { orderNumberPrefix: "NX", storeName: "Nexload", },
      overrideAccess: false,
      req,
      slug: "store-settings",
      user: req.user,
    });
    const discount = await payload.create({
      collection: "discounts",
      data: {
        active: false,
        basisPoints: 1_000,
        code: `save-${unique}`,
        endsAt: new Date(Date.now() + 86_400_000).toISOString(),
        fixedAmount: null,
        kind: "percentage",
        maxDiscount: null,
        minSubtotal: 0,
        perCustomerLimit: null,
        scope: "products",
        startsAt: new Date(Date.now() - 86_400_000).toISOString(),
        usageLimit: null,
      },
      overrideAccess: false,
      req,
      user: req.user,
    });
    await payload.create({
      collection: "discount-products",
      data: { discount: discount.id, product: product.id, },
      overrideAccess: false,
      req,
      user: req.user,
    });
    await payload.update({
      collection: "discounts",
      data: { active: true, },
      id: discount.id,
      overrideAccess: false,
      req,
      user: req.user,
    });
    const first = await createCustomerCheckout(payload, req, variant.id);
    const customerReq = await customerRequest(payload, first.customer.id);
    const { cartHandlers, } = await import("../carts/cart.operations");
    const { checkoutHandlers, } = await import("./checkout.operations");
    await assert.rejects(checkoutHandlers.preview({
      errors,
      input: {
        addressId: first.address.id,
        customerId: first.customer.id,
        discountCode: "missing-code",
        shippingMethodId: shipping.id,
      },
      req: customerReq,
    } as never), /CONFLICT/);
    const quote = await cartHandlers.quote({
      errors,
      input: { customerId: first.customer.id, discountCode: discount.code, },
      req: customerReq,
    } as never);
    const preview = await checkoutHandlers.preview({
      errors,
      input: {
        addressId: first.address.id,
        customerId: first.customer.id,
        discountCode: discount.code,
        shippingMethodId: shipping.id,
      },
      req: customerReq,
    } as never);
    assert.equal(quote.subtotal, 200);
    assert.equal(quote.discountedSubtotal, 180);
    assert.deepEqual(quote.discountResult, preview.discountResult);
    assert.equal(preview.finalAmount, 210);

    const order = await checkoutHandlers.placeOrder({
      errors,
      input: {
        addressId: first.address.id,
        customerId: first.customer.id,
        discountCode: discount.code,
        idempotencyKey: randomUUID(),
        shippingMethodId: shipping.id,
      },
      req: await customerRequest(payload, first.customer.id),
    } as never);
    const persistedOrder = await payload.findByID({
      collection: "orders",
      depth: 0,
      id: order.id,
      overrideAccess: false,
      req,
      user: req.user,
    });
    assert.equal(persistedOrder.subtotal, quote.subtotal);
    assert.equal(persistedOrder.discountAmount, quote.discountResult.discountAmount);
    assert.equal(persistedOrder.finalAmount, preview.finalAmount);
    assert.deepEqual(persistedOrder.discountSnapshot, {
      amount: 20,
      code: discount.code,
      eligibleSubtotal: 200,
      kind: "percentage",
      scope: "products",
      value: 1_000,
    });

    const rollbackFixture = await createCustomerCheckout(payload, req, variant.id);
    const rollbackCustomerReq = await customerRequest(payload, rollbackFixture.customer.id);
    const rollbackQuote = await cartHandlers.quote({
      errors,
      input: { customerId: rollbackFixture.customer.id, discountCode: discount.code, },
      req: rollbackCustomerReq,
    } as never);
    assert.equal(rollbackQuote.discountResult.status, "applied");
    const stockBefore = (await payload.findByID({
      collection: "product-variants", id: variant.id, overrideAccess: false, req, user: req.user,
    })).stockQuantity;
    const [orderItemsBefore, redemptionsBefore, outboxBefore] = await Promise.all([
      payload.count({ collection: "order-items", overrideAccess: false, req, user: req.user, }),
      payload.count({
        collection: "discount-redemptions",
        overrideAccess: false,
        req,
        user: req.user,
        where: { discount: { equals: discount.id, }, },
      }),
      payload.count({ collection: "outbox-events", overrideAccess: false, req, user: req.user, }),
    ]);
    const originalCreate = payload.create.bind(payload);
    payload.create = (async (args: Parameters<typeof originalCreate>[0]) => {
      if (args.collection === "outbox-events") throw new Error("TEST_OUTBOX_FAILURE");
      return originalCreate(args as never);
    }) as typeof originalCreate;
    const rollbackKey = randomUUID();
    try {
      await assert.rejects(checkoutHandlers.placeOrder({
        errors,
        input: {
          addressId: rollbackFixture.address.id,
          customerId: rollbackFixture.customer.id,
          discountCode: discount.code,
          idempotencyKey: rollbackKey,
          shippingMethodId: shipping.id,
        },
        req: await customerRequest(payload, rollbackFixture.customer.id),
      } as never), /TEST_OUTBOX_FAILURE/);
    } finally {
      payload.create = originalCreate as typeof payload.create;
    }
    const rolledBackOrders = await payload.count({
      collection: "orders",
      overrideAccess: false,
      req,
      user: req.user,
      where: { idempotencyKey: { equals: rollbackKey, }, },
    });
    const rolledBackCart = await payload.findByID({
      collection: "carts", id: rollbackFixture.cart.id, overrideAccess: false, req, user: req.user,
    });
    const stockAfter = (await payload.findByID({
      collection: "product-variants", id: variant.id, overrideAccess: false, req, user: req.user,
    })).stockQuantity;
    const [orderItemsAfter, redemptionsAfter, outboxAfter] = await Promise.all([
      payload.count({ collection: "order-items", overrideAccess: false, req, user: req.user, }),
      payload.count({
        collection: "discount-redemptions",
        overrideAccess: false,
        req,
        user: req.user,
        where: { discount: { equals: discount.id, }, },
      }),
      payload.count({ collection: "outbox-events", overrideAccess: false, req, user: req.user, }),
    ]);
    assert.equal(rolledBackOrders.totalDocs, 0);
    assert.equal(orderItemsAfter.totalDocs, orderItemsBefore.totalDocs);
    assert.equal(redemptionsAfter.totalDocs, redemptionsBefore.totalDocs);
    assert.equal(outboxAfter.totalDocs, outboxBefore.totalDocs);
    assert.equal(rolledBackCart.status, "active");
    assert.equal(stockAfter, stockBefore);

    const limited = await payload.create({
      collection: "discounts",
      data: {
        active: false,
        basisPoints: 1_000,
        code: `limited-${unique}`,
        endsAt: new Date(Date.now() + 86_400_000).toISOString(),
        fixedAmount: null,
        kind: "percentage",
        maxDiscount: null,
        minSubtotal: 0,
        perCustomerLimit: null,
        scope: "products",
        startsAt: new Date(Date.now() - 86_400_000).toISOString(),
        usageLimit: 1,
      },
      overrideAccess: false,
      req,
      user: req.user,
    });
    await payload.create({
      collection: "discount-products",
      data: { discount: limited.id, product: product.id, },
      overrideAccess: false,
      req,
      user: req.user,
    });
    await payload.update({
      collection: "discounts", data: { active: true, }, id: limited.id,
      overrideAccess: false, req, user: req.user,
    });
    const concurrentA = await createCustomerCheckout(payload, req, variant.id);
    const concurrentB = await createCustomerCheckout(payload, req, variant.id);
    const results = await Promise.allSettled([
      checkoutHandlers.placeOrder({
        errors,
        input: {
          addressId: concurrentA.address.id,
          customerId: concurrentA.customer.id,
          discountCode: limited.code,
          idempotencyKey: randomUUID(),
          shippingMethodId: shipping.id,
        },
        req: await customerRequest(payload, concurrentA.customer.id),
      } as never),
      checkoutHandlers.placeOrder({
        errors,
        input: {
          addressId: concurrentB.address.id,
          customerId: concurrentB.customer.id,
          discountCode: limited.code,
          idempotencyKey: randomUUID(),
          shippingMethodId: shipping.id,
        },
        req: await customerRequest(payload, concurrentB.customer.id),
      } as never),
    ]);
    assert.equal(results.filter(({ status, }) => status === "fulfilled").length, 1);
    assert.equal(results.filter(({ status, }) => status === "rejected").length, 1);
    const redemptions = await payload.count({
      collection: "discount-redemptions",
      overrideAccess: false,
      req,
      user: req.user,
      where: { discount: { equals: limited.id, }, },
    });
    assert.equal(redemptions.totalDocs, 1);
  } finally {
    if (payload) await closePayload(payload);
    if (created) await admin.query(`DROP DATABASE "${databaseName}"`);
    await admin.end();
  }
});
