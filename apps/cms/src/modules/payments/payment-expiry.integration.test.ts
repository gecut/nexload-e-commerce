import assert from "node:assert/strict";
import { randomInt, randomUUID } from "node:crypto";
import test from "node:test";

import { Client } from "pg";

import type { Payload, PayloadRequest } from "payload";

// This opt-in test connection is intentionally outside the Turbo task cache.
// eslint-disable-next-line turbo/no-undeclared-env-vars
const databaseUrl = process.env.TEST_DATABASE_URL;

type Fixture = {
  attemptId: number
  authority: string
  orderId: number
  paymentId: number
  variantId: number
};

type PoolClient = { release?: () => void };

type PayloadPool = {
  _clients?: PoolClient[]
  _idle?: Array<{ client: PoolClient }>
  end?: () => Promise<void>
};

async function closePayloadPool(payload: Payload): Promise<void> {
  const pool = (payload.db as typeof payload.db & { pool?: PayloadPool }).pool;
  if (!pool) return;

  // Payload's postgres adapter keeps its initial health-check client checked out.
  // Release only that non-idle client after all test transactions are closed.
  const idleClients = new Set(pool._idle?.map(({ client, }) => client) ?? []);
  for (const client of pool._clients ?? []) {
    if (!idleClients.has(client)) client.release?.();
  }
  await pool.end?.();
}

const handlerErrors = {
  CONFLICT: () => new Error("CONFLICT"),
  NOT_FOUND: () => new Error("NOT_FOUND"),
};

async function createAdminRequest(payload: Payload): Promise<PayloadRequest> {
  const { createLocalReq, } = await import("payload");
  return createLocalReq({
    user: {
      collection: "staff",
      id: 999_999_999,
      role: "admin",
      status: "active",
    } as never,
  }, payload);
}

async function resolvePayloadDatabaseUrl(connectionString: string): Promise<string> {
  const probe = new Client({ connectionString, });
  await probe.connect();
  try {
    const result = await probe.query<{ current_user: string }>(
      "SELECT current_user",
    );
    const currentUser = result.rows[0]?.current_user;
    assert.ok(currentUser);
    const url = new URL(connectionString);
    url.username = currentUser;
    return url.toString();
  } finally {
    await probe.end();
  }
}

async function createFixture(
  payload: Payload,
  paymentDeadline: string,
): Promise<Fixture> {
  const req = await createAdminRequest(payload);
  const unique = randomUUID();
  const customer = await payload.create({
    collection: "customers",
    data: {
      phone: `+989${randomInt(100_000_000, 1_000_000_000)}`,
      status: "active",
    },
    overrideAccess: false,
    req,
    user: req.user,
  });
  const product = await payload.create({
    collection: "products",
    data: {
      slug: `phase0-${unique}`,
      slugLock: true,
      status: "draft",
      title: `Phase 0 ${unique}`,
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
      sku: `PHASE0-${unique}`,
      stockQuantity: 5,
      title: "Default",
    },
    overrideAccess: false,
    req,
    user: req.user,
  });
  const order = await payload.create({
    collection: "orders",
    data: {
      customer: customer.id,
      customerSnapshot: {
        firstName: "تست",
        lastName: "هم‌زمانی",
        phone: customer.phone,
      },
      discountAmount: 0,
      finalAmount: 200,
      idempotencyKey: unique,
      number: `PHASE0-${unique}`,
      paymentDeadline,
      shippingAddressSnapshot: {
        addressLine: "خیابان تست",
        city: "تهران",
        plaque: "۱",
        postalCode: "1234567890",
        province: "تهران",
        recipientFirstName: "تست",
        recipientLastName: "هم‌زمانی",
        recipientPhone: customer.phone,
        unit: null,
      },
      shippingAmount: 0,
      shippingMethodSnapshot: {
        code: "test",
        deliveryEstimate: "یک روز",
        freeAbove: null,
        price: 0,
        title: "تست",
      },
      status: "pending-payment",
      stockReleasedAt: null,
      subtotal: 200,
    },
    overrideAccess: false,
    req,
    user: req.user,
  });
  await payload.create({
    collection: "order-items",
    data: {
      lineTotal: 200,
      order: order.id,
      product: product.id,
      productSnapshot: {
        options: [],
        productId: String(product.id),
        sku: variant.sku,
        slug: product.slug,
        title: product.title,
        variantId: String(variant.id),
        variantTitle: variant.title,
      },
      pricingSnapshot: {
        baseUnitPrice: 100,
        effectiveUnitPrice: 100,
        maximumQuantity: null,
        minimumQuantity: null,
        source: "base",
        tierId: null,
      },
      quantity: 2,
      unitPrice: 100,
      variant: variant.id,
    },
    overrideAccess: false,
    req,
    user: req.user,
  });
  const payment = await payload.create({
    collection: "payments",
    data: {
      amount: 200,
      order: order.id,
      paidAmount: 0,
      refundedAmount: 0,
      status: "pending",
    },
    overrideAccess: false,
    req,
    user: req.user,
  });
  const authority = `authority-${unique}`;
  const attempt = await payload.create({
    collection: "payment-attempts",
    data: {
      amount: 200,
      authority,
      expiresAt: paymentDeadline,
      idempotencyKey: unique,
      payment: payment.id,
      provider: "test-provider",
      status: "redirected",
    },
    overrideAccess: false,
    req,
    user: req.user,
  });
  return {
    attemptId: attempt.id,
    authority,
    orderId: order.id,
    paymentId: payment.id,
    variantId: variant.id,
  };
}

async function runExpiry(req: PayloadRequest) {
  const { orderExpiryTask, } = await import("../../jobs/order-expiry.task");
  const handler = orderExpiryTask.handler;
  if (typeof handler !== "function") {
    throw new Error("ORDER_EXPIRY_HANDLER_IS_NOT_CALLABLE");
  }
  return handler({ req, } as never);
}

async function waitForOrderLockWaiters(
  observer: Client,
  minimum: number,
): Promise<void> {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const result = await observer.query<{ count: number }>(`
      SELECT count(*)::int AS count
      FROM pg_stat_activity
      WHERE datname = current_database()
        AND wait_event_type = 'Lock'
        AND query ILIKE '%stock_released_at%'
        AND query ILIKE '%FROM orders%'
    `);
    if ((result.rows[0]?.count ?? 0) >= minimum) return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error(`EXPECTED_${minimum}_ORDER_LOCK_WAITERS`);
}

test("real Payload verification and expiry preserve payment and stock invariants", {
  skip: databaseUrl ? false : "TEST_DATABASE_URL is not configured",
}, async () => {
  assert.ok(databaseUrl);
  const payloadDatabaseUrl = await resolvePayloadDatabaseUrl(databaseUrl);
  // eslint-disable-next-line turbo/no-undeclared-env-vars
  process.env.DATABASE_URL = payloadDatabaseUrl;
  (process.env as Record<string, string | undefined>).NODE_ENV = "test";
  const { getPayload, } = await import("payload");
  const { default: config, } = await import("../../payload.config");
  const { paymentHandlers, } = await import("./payment.operations");
  const resolvedConfig = await config;
  const payload = await getPayload({
    config: Promise.resolve({
      ...resolvedConfig,
      admin: {
        ...resolvedConfig.admin,
        importMap: {
          ...resolvedConfig.admin.importMap,
          autoGenerate: false,
        },
      },
      jobs: { ...resolvedConfig.jobs, autoRun: [], },
      telemetry: false,
      typescript: {
        ...resolvedConfig.typescript,
        autoGenerate: false,
      },
    }),
  });
  const observer = new Client({ connectionString: payloadDatabaseUrl, });
  const gate = new Client({ connectionString: payloadDatabaseUrl, });
  await Promise.all([observer.connect(), gate.connect()]);
  try {
    const fixture = await createFixture(
      payload,
      new Date(Date.now() - 60_000).toISOString(),
    );
    await gate.query("BEGIN");
    await gate.query("SELECT id FROM orders WHERE id = $1 FOR UPDATE", [fixture.orderId]);

    const expiryReq = await createAdminRequest(payload);
    const expiry = runExpiry(expiryReq);
    await waitForOrderLockWaiters(observer, 1);

    const verificationReq = await createAdminRequest(payload);
    const verification = paymentHandlers.recordVerification({
      errors: handlerErrors,
      input: {
        provider: "test-provider",
        providerData: { success: true, },
        providerReference: fixture.authority,
        verifiedAmount: 200,
      },
      req: verificationReq,
    } as never);
    await waitForOrderLockWaiters(observer, 2);
    await gate.query("COMMIT");

    const [expiryResult, verificationResult] = await Promise.all([expiry, verification]);
    assert.ok("output" in expiryResult);
    assert.ok(expiryResult.output.expired >= 1);
    assert.equal(verificationResult.status, "succeeded");

    const [
      order,
      payment,
      attempt,
      variant,
      verifications,
      orderExpiredOutbox,
      lateConfirmedOutbox,
      paidEvents,
    ] = await Promise.all([
      payload.findByID({ collection: "orders", depth: 0, id: fixture.orderId, }),
      payload.findByID({ collection: "payments", depth: 0, id: fixture.paymentId, }),
      payload.findByID({ collection: "payment-attempts", depth: 0, id: fixture.attemptId, }),
      payload.findByID({ collection: "product-variants", depth: 0, id: fixture.variantId, }),
      payload.count({
        collection: "payment-verifications",
        where: { attempt: { equals: fixture.attemptId, }, },
      }),
      payload.find({
        collection: "outbox-events",
        depth: 0,
        where: {
          and: [
            { aggregateId: { equals: String(fixture.orderId), }, },
            { aggregate: { equals: "order", }, },
            { type: { equals: "order.expired", }, }
          ],
        },
      }),
      payload.find({
        collection: "outbox-events",
        depth: 0,
        where: {
          and: [
            { aggregateId: { equals: String(fixture.paymentId), }, },
            { aggregate: { equals: "payment", }, },
            { type: { equals: "payment.late-confirmed", }, }
          ],
        },
      }),
      payload.count({
        collection: "order-events",
        where: {
          and: [
            { order: { equals: fixture.orderId, }, },
            { type: { equals: "paid", }, }
          ],
        },
      })
    ]);
    assert.equal(order.status, "expired");
    assert.ok(order.stockReleasedAt);
    assert.equal(payment.status, "paid");
    assert.equal(payment.paidAmount, 200);
    assert.equal(attempt.status, "verified");
    assert.equal(variant.stockQuantity, 7);
    assert.equal(verifications.totalDocs, 1);
    assert.equal(paidEvents.totalDocs, 0);
    assert.equal(orderExpiredOutbox.totalDocs, 1);
    assert.equal(lateConfirmedOutbox.totalDocs, 1);
    assert.deepEqual(lateConfirmedOutbox.docs[0]?.payload, {
      orderId: fixture.orderId,
      paymentId: fixture.paymentId,
    });

    await runExpiry(await createAdminRequest(payload));
    const variantAfterReplay = await payload.findByID({
      collection: "product-variants",
      depth: 0,
      id: fixture.variantId,
    });
    assert.equal(variantAfterReplay.stockQuantity, 7);

    const rollbackFixture = await createFixture(
      payload,
      new Date(Date.now() - 60_000).toISOString(),
    );
    const triggerName = `phase0_fail_${randomUUID().replaceAll("-", "")}`;
    await observer.query(`
      CREATE FUNCTION "${triggerName}"() RETURNS trigger AS $$
      BEGIN
        IF NEW.type = 'order.expired'
          AND NEW.aggregate_id = '${rollbackFixture.orderId}' THEN
          RAISE EXCEPTION 'injected outbox failure';
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
      CREATE TRIGGER "${triggerName}"
      BEFORE INSERT ON outbox_events
      FOR EACH ROW EXECUTE FUNCTION "${triggerName}"();
    `);
    try {
      await runExpiry(await createAdminRequest(payload));
    } finally {
      await observer.query(`DROP TRIGGER IF EXISTS "${triggerName}" ON outbox_events`);
      await observer.query(`DROP FUNCTION IF EXISTS "${triggerName}"()`);
    }

    const [rolledBackOrder, rolledBackVariant, expiredEvents, expiredOutbox] = await Promise.all([
      payload.findByID({ collection: "orders", depth: 0, id: rollbackFixture.orderId, }),
      payload.findByID({
        collection: "product-variants",
        depth: 0,
        id: rollbackFixture.variantId,
      }),
      payload.count({
        collection: "order-events",
        where: {
          and: [
            { order: { equals: rollbackFixture.orderId, }, },
            { type: { equals: "expired", }, }
          ],
        },
      }),
      payload.count({
        collection: "outbox-events",
        where: {
          and: [
            { aggregateId: { equals: String(rollbackFixture.orderId), }, },
            { type: { equals: "order.expired", }, }
          ],
        },
      })
    ]);
    assert.equal(rolledBackOrder.status, "pending-payment");
    assert.equal(rolledBackOrder.stockReleasedAt, null);
    assert.equal(rolledBackVariant.stockQuantity, 5);
    assert.equal(expiredEvents.totalDocs, 0);
    assert.equal(expiredOutbox.totalDocs, 0);
  } finally {
    await gate.query("ROLLBACK").catch(() => undefined);
    await gate.end();
    await observer.end();
    await closePayloadPool(payload);
    await payload.destroy();
  }
});
