import assert from "node:assert/strict";
import { createHmac, randomInt, randomUUID } from "node:crypto";
import test from "node:test";

import { Client } from "pg";

import type { Payload, PayloadRequest } from "payload";

// eslint-disable-next-line turbo/no-undeclared-env-vars
const databaseUrl = process.env.TEST_DATABASE_URL;

async function payloadConnectionString(connectionString: string): Promise<string> {
  const client = new Client({ connectionString, });
  await client.connect();
  try {
    const result = await client.query<{ current_user: string }>("SELECT current_user");
    const user = result.rows[0]?.current_user;
    assert.ok(user);
    const url = new URL(connectionString);
    url.username = user;
    return url.toString();
  } finally {
    await client.end();
  }
}

async function adminRequest(payload: Payload): Promise<PayloadRequest> {
  const { createLocalReq, } = await import("payload");
  return createLocalReq({
    user: {
      collection: "staff",
      id: 999_999_998,
      role: "admin",
      status: "active",
    } as never,
  }, payload);
}

async function customerRequest(
  payload: Payload,
  customerId: number,
): Promise<PayloadRequest> {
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

async function waitForProductLockWaiters(
  observer: Client,
  minimum: number,
): Promise<void> {
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    const result = await observer.query<{ count: string }>(`
      SELECT count(*)::text AS count
      FROM pg_stat_activity
      WHERE datname = current_database()
        AND wait_event_type = 'Lock'
        AND (
          (query ILIKE '%FROM products%' AND query ILIKE '%FOR UPDATE%')
          OR query ILIKE 'UPDATE pricing_tier_prices%'
          OR query ILIKE 'UPDATE product_variants%'
        )
    `);
    if (Number(result.rows[0]?.count ?? 0) >= minimum) return;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error(`Expected at least ${minimum} product lock waiter(s)`);
}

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

test("real Payload checkout atomically snapshots tiers while enforcing coverage and retirement", {
  skip: databaseUrl ? false : "TEST_DATABASE_URL is not configured",
}, async () => {
  assert.ok(databaseUrl);
  const connectionString = await payloadConnectionString(databaseUrl);
  // eslint-disable-next-line turbo/no-undeclared-env-vars
  process.env.DATABASE_URL = connectionString;
  (process.env as Record<string, string | undefined>).NODE_ENV = "test";
  const { getPayload, } = await import("payload");
  const { default: config, } = await import("../../payload.config");
  const resolvedConfig = await config;
  const payload = await getPayload({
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
  try {
    const req = await adminRequest(payload);
    const unique = randomUUID();
    const product = await payload.create({
      collection: "products",
      data: {
        slug: `local-tier-${unique}`,
        slugLock: true,
        status: "draft",
        title: `Local tier ${unique}`,
      },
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
        sku: `LOCAL-${unique}`,
        stockQuantity: 10,
        title: "Default",
      },
      overrideAccess: false,
      req,
      user: req.user,
    });
    const secondVariant = await payload.create({
      collection: "product-variants",
      data: {
        active: true,
        price: 200,
        product: product.id,
        sku: `LOCAL-SECOND-${unique}`,
        stockQuantity: 10,
        title: "Second",
      },
      overrideAccess: false,
      req,
      user: req.user,
    });
    const tier = await payload.create({
      collection: "pricing-tiers",
      data: {
        active: false,
        maximumQuantity: null,
        minimumQuantity: 2,
        product: product.id,
      },
      overrideAccess: false,
      req,
      user: req.user,
    });

    await assert.rejects(
      payload.update({
        collection: "pricing-tiers",
        data: { active: true, },
        id: tier.id,
        overrideAccess: false,
        req,
        user: req.user,
      }),
      /برای همه تنوع‌های فعال محصول قیمت این سطح را ثبت کنید/,
    );
    const tierPrice = await payload.create({
      collection: "pricing-tier-prices",
      data: { pricingTier: tier.id, unitPrice: 90, variant: variant.id, },
      overrideAccess: false,
      req,
      user: req.user,
    });
    const secondTierPrice = await payload.create({
      collection: "pricing-tier-prices",
      data: { pricingTier: tier.id, unitPrice: 170, variant: secondVariant.id, },
      overrideAccess: false,
      req,
      user: req.user,
    });
    const activeTier = await payload.update({
      collection: "pricing-tiers",
      data: { active: true, },
      id: tier.id,
      overrideAccess: false,
      req,
      user: req.user,
    });
    assert.equal(activeTier.active, true);
    await assert.rejects(
      payload.delete({
        collection: "pricing-tiers",
        id: tier.id,
        overrideAccess: false,
        req,
        user: req.user,
      }),
    );

    const customer = await payload.create({
      collection: "customers",
      data: {
        firstName: "تست",
        lastName: "قیمت‌گذاری",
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
        recipientLastName: "قیمت‌گذاری",
        recipientPhone: customer.phone,
        unit: null,
      },
      overrideAccess: false,
      req,
      user: req.user,
    });
    const shipping = await payload.create({
      collection: "shipping-methods",
      data: {
        active: true,
        code: `local-${unique}`,
        deliveryEstimate: "یک روز",
        freeAbove: null,
        price: 0,
        sortOrder: 0,
        title: "ارسال تست",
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
      data: { cart: cart.id, quantity: 2, variant: variant.id, },
      overrideAccess: false,
      req,
      user: req.user,
    });
    await payload.create({
      collection: "cart-items",
      data: { cart: cart.id, quantity: 1, variant: secondVariant.id, },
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

    const gate = new Client({ connectionString, });
    const updater = new Client({ connectionString, });
    const observer = new Client({ connectionString, });
    await gate.connect();
    await updater.connect();
    await observer.connect();
    try {
      await gate.query("BEGIN");
      await gate.query("SELECT id FROM products WHERE id = $1 FOR UPDATE", [product.id]);

      const checkoutReq = await customerRequest(payload, customer.id);
      const { checkoutHandlers, } = await import("../checkout/checkout.operations");
      const errors = {
        CONFLICT: ({ cause, }: { cause?: unknown } = {}) => Object.assign(
          new Error("CONFLICT"),
          { cause, },
        ),
        FORBIDDEN: ({ cause, }: { cause?: unknown } = {}) => Object.assign(
          new Error("FORBIDDEN"),
          { cause, },
        ),
      };
      const checkoutPromise = checkoutHandlers.placeOrder({
        errors,
        input: {
          addressId: address.id,
          customerId: customer.id,
          idempotencyKey: randomUUID(),
          shippingMethodId: shipping.id,
        },
        req: checkoutReq,
      } as never);
      await waitForProductLockWaiters(observer, 1);

      await updater.query("BEGIN");
      const updatePromise = updater.query(
        `UPDATE pricing_tier_prices
         SET unit_price = CASE id WHEN $1 THEN 80 WHEN $2 THEN 160 END
         WHERE id IN ($1, $2)`,
        [tierPrice.id, secondTierPrice.id],
      );
      await waitForProductLockWaiters(observer, 2);
      await gate.query("COMMIT");

      const orderSummary = await checkoutPromise;
      await updatePromise;
      await updater.query("COMMIT");
      const orderItems = await payload.find({
        collection: "order-items",
        depth: 0,
        overrideAccess: false,
        pagination: false,
        req,
        user: req.user,
        where: { order: { equals: orderSummary.id, }, },
      });
      assert.equal(orderItems.docs.length, 2);
      const snapshots = orderItems.docs
        .map((orderItem) => ({
          base: orderItem.pricingSnapshot.baseUnitPrice,
          effective: orderItem.pricingSnapshot.effectiveUnitPrice,
          lineTotal: orderItem.lineTotal,
          quantity: orderItem.quantity,
          source: orderItem.pricingSnapshot.source,
          tier: orderItem.pricingTier,
          tierId: orderItem.pricingSnapshot.tierId,
          threshold: orderItem.pricingSnapshot.minimumQuantity,
          unitPrice: orderItem.unitPrice,
        }))
        .sort((left, right) => left.base - right.base);
      assert.deepEqual(snapshots, [
        {
          base: 100, effective: 90, lineTotal: 180, quantity: 2,
          source: "tier", tier: tier.id, tierId: tier.id, threshold: 2, unitPrice: 90,
        },
        {
          base: 200, effective: 170, lineTotal: 170, quantity: 1,
          source: "tier", tier: tier.id, tierId: tier.id, threshold: 2, unitPrice: 170,
        }
      ]);
      const persistedPrices = await observer.query<{ id: number, unit_price: number }>(
        "SELECT id, unit_price FROM pricing_tier_prices WHERE id IN ($1, $2) ORDER BY id",
        [tierPrice.id, secondTierPrice.id],
      );
      assert.deepEqual(
        persistedPrices.rows.map(({ unit_price, }) => Number(unit_price)).sort((a, b) => a - b),
        [80, 160],
      );

      const baseProduct = await payload.create({
        collection: "products",
        data: {
          slug: `local-base-${unique}`,
          slugLock: true,
          status: "draft",
          title: `Local base ${unique}`,
        },
        overrideAccess: false,
        req,
        user: req.user,
      });
      const baseVariant = await payload.create({
        collection: "product-variants",
        data: {
          active: true,
          price: 100,
          product: baseProduct.id,
          sku: `LOCAL-BASE-${unique}`,
          stockQuantity: 10,
          title: "Base",
        },
        overrideAccess: false,
        req,
        user: req.user,
      });
      await assert.rejects(
        payload.update({
          collection: "pricing-tiers",
          data: { product: baseProduct.id, },
          id: tier.id,
          overrideAccess: false,
          req,
          user: req.user,
        }),
        /تغییر محصول سطح قیمت پس از ایجاد مجاز نیست/,
      );
      await assert.rejects(
        payload.update({
          collection: "product-variants",
          data: { product: baseProduct.id, },
          id: variant.id,
          overrideAccess: false,
          req,
          user: req.user,
        }),
        /تغییر محصول تنوع پس از ایجاد مجاز نیست/,
      );
      const secondCart = await payload.create({
        collection: "carts",
        data: { customer: customer.id, status: "active", },
        overrideAccess: false,
        req,
        user: req.user,
      });
      await payload.create({
        collection: "cart-items",
        data: { cart: secondCart.id, quantity: 2, variant: baseVariant.id, },
        overrideAccess: false,
        req,
        user: req.user,
      });

      await gate.query("BEGIN");
      await gate.query("SELECT id FROM products WHERE id = $1 FOR UPDATE", [baseProduct.id]);
      await updater.query("BEGIN");
      const basePriceUpdate = updater.query(
        "UPDATE product_variants SET price = 80 WHERE id = $1",
        [baseVariant.id],
      );
      await waitForProductLockWaiters(observer, 1);
      const baseCheckout = checkoutHandlers.placeOrder({
        errors,
        input: {
          addressId: address.id,
          customerId: customer.id,
          idempotencyKey: randomUUID(),
          shippingMethodId: shipping.id,
        },
        req: await customerRequest(payload, customer.id),
      } as never);
      await waitForProductLockWaiters(observer, 2);
      await gate.query("COMMIT");
      await basePriceUpdate;
      await updater.query("COMMIT");
      const baseOrder = await baseCheckout;
      const baseOrderItems = await payload.find({
        collection: "order-items",
        depth: 0,
        overrideAccess: false,
        pagination: false,
        req,
        user: req.user,
        where: { order: { equals: baseOrder.id, }, },
      });
      assert.equal(baseOrderItems.docs.length, 1);
      assert.deepEqual(baseOrderItems.docs[0]?.pricingSnapshot, {
        baseUnitPrice: 80,
        effectiveUnitPrice: 80,
        maximumQuantity: null,
        minimumQuantity: null,
        source: "base",
        tierId: null,
      });
      assert.equal(baseOrderItems.docs[0]?.unitPrice, 80);
      assert.equal(baseOrderItems.docs[0]?.lineTotal, 160);
    } finally {
      await gate.query("ROLLBACK").catch(() => undefined);
      await updater.query("ROLLBACK").catch(() => undefined);
      await gate.end();
      await updater.end();
      await observer.end();
    }
  } finally {
    await closePayload(payload);
  }
});
