import assert from "node:assert/strict";
import { createHmac, randomInt, randomUUID } from "node:crypto";
import test from "node:test";

import { drizzle } from "@payloadcms/db-postgres/drizzle/node-postgres";
import { Client } from "pg";

import { applyCurrentMigrations } from "../../test-utils/apply-current-migrations";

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

async function localRequest(
  payload: Payload,
  user: PayloadRequest["user"],
  assertedCustomerId?: number,
): Promise<PayloadRequest> {
  const { createLocalReq, } = await import("payload");
  const req = await createLocalReq({ user: user ?? undefined, }, payload);
  if (assertedCustomerId !== undefined) {
    const issuedAt = String(Math.floor(Date.now() / 1_000));
    const { cmsEnv, } = await import("../../lib/env");
    const signature = createHmac("sha256", cmsEnv.customerAssertionSecret)
      .update(`${assertedCustomerId}:${issuedAt}`)
      .digest("base64url");
    req.headers.set("x-customer-id", String(assertedCustomerId));
    req.headers.set("x-customer-issued-at", issuedAt);
    req.headers.set("x-customer-signature", signature);
  }
  return req;
}

const operationErrors = {
  CONFLICT: ({ cause, }: { cause?: unknown } = {}) => Object.assign(
    new Error("CONFLICT"),
    { cause, },
  ),
  FORBIDDEN: ({ cause, }: { cause?: unknown } = {}) => Object.assign(
    new Error("FORBIDDEN"),
    { cause, },
  ),
};

async function createOrder(
  payload: Payload,
  req: PayloadRequest,
  customerId: number,
  status: "pending-payment" | "paid" | "processing" | "shipped" | "delivered",
): Promise<number> {
  const order = await payload.create({
    collection: "orders",
    data: {
      customer: customerId,
      customerSnapshot: {
        firstName: "خریدار",
        lastName: "آزمایشی",
        phone: `+989${randomInt(100_000_000, 1_000_000_000)}`,
      },
      discountAmount: 0,
      discountSnapshot: null,
      finalAmount: 100,
      idempotencyKey: randomUUID(),
      number: `REV-${randomUUID()}`,
      paymentDeadline: new Date(Date.now() + 60_000).toISOString(),
      shippingAddressSnapshot: {
        addressLine: "خیابان تست",
        city: "تهران",
        plaque: "۱",
        postalCode: "1234567890",
        province: "تهران",
        recipientFirstName: "خریدار",
        recipientLastName: "آزمایشی",
        recipientPhone: `+989${randomInt(100_000_000, 1_000_000_000)}`,
        unit: null,
      },
      shippingAmount: 0,
      shippingMethodSnapshot: {
        code: "review-test",
        deliveryEstimate: "یک روز",
        freeAbove: null,
        price: 0,
        title: "ارسال تست",
      },
      status,
      stockReleasedAt: null,
      subtotal: 100,
    },
    overrideAccess: false,
    req,
    user: req.user,
  });
  return order.id;
}

async function createOrderItem(
  payload: Payload,
  req: PayloadRequest,
  orderId: number,
  productId: number,
): Promise<number> {
  const item = await payload.create({
    collection: "order-items",
    data: {
      lineTotal: 100,
      order: orderId,
      pricingSnapshot: {
        baseUnitPrice: 100,
        effectiveUnitPrice: 100,
        maximumQuantity: null,
        minimumQuantity: null,
        source: "base",
        tierId: null,
      },
      product: productId,
      productSnapshot: {
        options: [],
        productId: String(productId),
        sku: `REVIEW-${randomUUID()}`,
        slug: `review-${randomUUID()}`,
        title: "محصول تست",
        variantId: "1",
        variantTitle: "پیش‌فرض",
      },
      quantity: 1,
      unitPrice: 100,
      variant: null,
    },
    overrideAccess: false,
    req,
    user: req.user,
  });
  return item.id;
}

test("verified review submission enforces purchase ownership, duplicate mapping, and staff moderation", {
  skip: databaseUrl ? false : "TEST_DATABASE_URL is not configured",
  timeout: 120_000,
}, async () => {
  assert.ok(databaseUrl);
  const sourceUrl = new URL(databaseUrl);
  const maintenanceUrl = new URL(sourceUrl);
  maintenanceUrl.pathname = "/postgres";
  const databaseName = `nexload_reviews_${randomUUID().replaceAll("-", "")}`;
  const admin = new Client({ connectionString: maintenanceUrl.toString(), });
  await admin.connect();
  let created = false;
  let payload: Payload | null = null;
  try {
    await admin.query(`CREATE DATABASE "${databaseName}"`);
    created = true;
    const testUrl = new URL(sourceUrl);
    testUrl.pathname = `/${databaseName}`;
    const migrationClient = new Client({ connectionString: testUrl.toString(), });
    await migrationClient.connect();
    try {
      await applyCurrentMigrations(drizzle(migrationClient));
      const auditTable = await migrationClient.query<{ table_name: string | null }>(
        "SELECT to_regclass('public.review_purchase_audits')::text AS table_name",
      );
      assert.equal(auditTable.rows[0]?.table_name, "review_purchase_audits");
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

    const staff = await payload.create({
      collection: "staff",
      data: {
        firstName: "مدیر",
        lastName: "دیدگاه",
        password: randomUUID(),
        role: "admin",
        status: "active",
        username: `09${randomInt(100_000_000, 1_000_000_000)}`,
      },
      overrideAccess: true,
    });
    const adminUser = { ...staff, collection: "staff", } as never;
    const serviceUser = {
      active: true,
      collection: "service-accounts",
      id: 999_999_997,
      scopes: ["commerce:write"],
    } as never;
    const adminReq = await localRequest(payload, adminUser);
    const unique = randomUUID();
    const customer = await payload.create({
      collection: "customers",
      data: {
        firstName: "خریدار",
        lastName: "اصلی",
        phone: `+989${randomInt(100_000_000, 1_000_000_000)}`,
        status: "active",
      },
      overrideAccess: false,
      req: adminReq,
      user: adminReq.user,
    });
    const otherCustomer = await payload.create({
      collection: "customers",
      data: {
        firstName: "خریدار",
        lastName: "دیگر",
        phone: `+989${randomInt(100_000_000, 1_000_000_000)}`,
        status: "active",
      },
      overrideAccess: false,
      req: adminReq,
      user: adminReq.user,
    });
    const product = await payload.create({
      collection: "products",
      data: {
        slug: `review-${unique}`,
        slugLock: true,
        status: "draft",
        title: "محصول دیدگاه",
      },
      overrideAccess: false,
      req: adminReq,
      user: adminReq.user,
    });
    const { reviewHandlers, } = await import("./review.operations");

    const customerReq = await localRequest(payload, serviceUser, customer.id);
    await assert.rejects(reviewHandlers.submit?.({
      errors: operationErrors,
      input: {
        body: "این متن برای ثبت دیدگاه به اندازه کافی طولانی است.",
        customer: customer.id,
        product: product.id,
        rating: 5,
      },
      req: customerReq,
    } as never), /FORBIDDEN/u);

    const unpaidOrder = await createOrder(payload, adminReq, customer.id, "pending-payment");
    await createOrderItem(payload, adminReq, unpaidOrder, product.id);
    const otherOrder = await createOrder(payload, adminReq, otherCustomer.id, "paid");
    await createOrderItem(payload, adminReq, otherOrder, product.id);
    await assert.rejects(reviewHandlers.submit?.({
      errors: operationErrors,
      input: {
        body: "خرید مشتری دیگر نباید برای این مشتری پذیرفته شود.",
        customer: customer.id,
        product: product.id,
        rating: 4,
      },
      req: customerReq,
    } as never), /FORBIDDEN/u);

    const validOrder = await createOrder(payload, adminReq, customer.id, "paid");
    const selectedItemId = await createOrderItem(payload, adminReq, validOrder, product.id);
    const secondValidOrder = await createOrder(payload, adminReq, customer.id, "delivered");
    await createOrderItem(payload, adminReq, secondValidOrder, product.id);
    const submitted = await reviewHandlers.submit?.({
      errors: operationErrors,
      input: {
        body: "کیفیت محصول خوب بود و از خرید آن رضایت دارم.",
        customer: customer.id,
        product: product.id,
        rating: 5,
        title: "خرید رضایت‌بخش",
      },
      req: customerReq,
    } as never);
    assert.equal(submitted?.verifiedPurchase, true);
    const persisted = await payload.find({
      collection: "reviews",
      depth: 0,
      overrideAccess: true,
      where: { id: { equals: submitted?.id, }, },
    });
    assert.equal(persisted.docs[0]?.orderItem, selectedItemId);
    assert.equal(persisted.docs[0]?.verifiedPurchase, true);
    assert.equal(persisted.docs[0]?.status, "pending");

    await assert.rejects(reviewHandlers.submit?.({
      errors: operationErrors,
      input: {
        body: "ثبت دیدگاه تکراری باید با خطای تعارض پاسخ داده شود.",
        customer: customer.id,
        product: product.id,
        rating: 4,
      },
      req: customerReq,
    } as never), /CONFLICT/u);

    const concurrentProduct = await payload.create({
      collection: "products",
      data: {
        slug: `review-concurrent-${unique}`,
        slugLock: true,
        status: "draft",
        title: "محصول دیدگاه هم‌زمان",
      },
      overrideAccess: false,
      req: adminReq,
      user: adminReq.user,
    });
    await createOrderItem(payload, adminReq, validOrder, concurrentProduct.id);
    const concurrentInput = {
      body: "این دیدگاه هم‌زمان فقط باید یک بار در پایگاه داده ثبت شود.",
      customer: customer.id,
      product: concurrentProduct.id,
      rating: 4,
    };
    const concurrentResults = await Promise.allSettled([
      reviewHandlers.submit?.({
        errors: operationErrors,
        input: concurrentInput,
        req: await localRequest(payload, serviceUser, customer.id),
      } as never),
      reviewHandlers.submit?.({
        errors: operationErrors,
        input: concurrentInput,
        req: await localRequest(payload, serviceUser, customer.id),
      } as never),
    ]);
    assert.equal(
      concurrentResults.filter(({ status, }) => status === "fulfilled").length,
      1,
    );
    const duplicateResult = concurrentResults.find(({ status, }) => status === "rejected");
    assert.equal(duplicateResult?.status, "rejected");
    if (duplicateResult?.status === "rejected") {
      assert.match(String(duplicateResult.reason), /CONFLICT/u);
    }

    const serviceReq = await localRequest(payload, serviceUser);
    await assert.rejects(payload.update({
      collection: "reviews",
      data: { status: "approved", },
      id: submitted!.id,
      overrideAccess: false,
      req: serviceReq,
      user: serviceReq.user,
    }));
    const moderated = await reviewHandlers.moderate?.({
      errors: operationErrors,
      input: { reviewId: submitted!.id, status: "approved", },
      req: adminReq,
    } as never);
    assert.equal(moderated?.status, "approved");

    const listed = await reviewHandlers.listForProduct?.({
      input: { page: 1, pageSize: 10, productId: product.id, },
      req: serviceReq,
    } as never);
    assert.equal(listed?.items[0]?.verifiedPurchase, true);

    const auditClient = new Client({ connectionString: testUrl.toString(), });
    await auditClient.connect();
    try {
      await auditClient.query("ALTER TABLE reviews ALTER COLUMN order_item_id DROP NOT NULL");
      const legacyReview = await auditClient.query<{ id: number }>(`
        INSERT INTO reviews (
          customer_id,
          product_id,
          order_item_id,
          verified_purchase,
          rating,
          body,
          status,
          updated_at,
          created_at
        ) VALUES ($1, $2, NULL, NULL, 3, 'legacy review', 'approved', now(), now())
        RETURNING id
      `, [otherCustomer.id, product.id]);
      const { up: auditLegacyReviews, } = await import(
        "../../migrations/20260823_180000_verified_reviews"
      );
      await auditLegacyReviews({ db: drizzle(auditClient), } as never);
      const reviewId = legacyReview.rows[0]?.id;
      assert.ok(reviewId);
      const audited = await auditClient.query<{
        issue: string
        order_item_id: number | null
        resolved_at: string | null
      }>(`
        SELECT a.issue, a.resolved_at, r.order_item_id
        FROM review_purchase_audits a
        INNER JOIN reviews r ON r.id = a.review_id
        WHERE a.review_id = $1
      `, [reviewId]);
      assert.deepEqual(audited.rows, [{
        issue: "missing-order-item",
        order_item_id: null,
        resolved_at: null,
      }]);
      const nullability = await auditClient.query<{ is_nullable: string }>(`
        SELECT is_nullable
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'reviews'
          AND column_name = 'order_item_id'
      `);
      assert.equal(nullability.rows[0]?.is_nullable, "YES");
      const legacyProjection = await reviewHandlers.listForProduct?.({
        input: { page: 1, pageSize: 10, productId: product.id, },
        req: serviceReq,
      } as never);
      assert.equal(
        legacyProjection?.items.find(({ id, }) => id === reviewId)?.verifiedPurchase,
        false,
      );
    } finally {
      await auditClient.end();
    }
  } finally {
    if (payload) await closePayload(payload);
    if (created) {
      await admin.query(
        "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1",
        [databaseName],
      );
      await admin.query(`DROP DATABASE "${databaseName}"`);
    }
    await admin.end();
  }
});
