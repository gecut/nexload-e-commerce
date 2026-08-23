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

import type { NotificationDelivery, OutboxEvent } from "../../generated/payload-types";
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

test("notification projector, customer operations, and SMS retries are transaction-safe", {
  skip: databaseUrl ? false : "TEST_DATABASE_URL is not configured",
  timeout: 120_000,
}, async () => {
  assert.ok(databaseUrl);
  const sourceUrl = new URL(databaseUrl);
  const maintenanceUrl = new URL(sourceUrl);
  maintenanceUrl.pathname = "/postgres";
  const databaseName = `nexload_notifications_${randomUUID().replaceAll("-", "")}`;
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
      const db = drizzle(migrationClient);
      await baselineUp({ db, } as never);
      await hardeningUp({ db, } as never);
      await tierPricingUp({ db, } as never);
      await discountEligibilityUp({ db, } as never);
      await notificationsUp({ db, } as never);
      const persistedIndexes = await migrationClient.query<{ indexname: string }>(`
        SELECT indexname
        FROM pg_indexes
        WHERE schemaname = 'public'
          AND tablename IN ('notifications', 'notification_deliveries')
      `);
      const indexNames = new Set(persistedIndexes.rows.map(({ indexname, }) => indexname));
      for (const indexName of [
        "notifications_event_key_idx",
        "notification_deliveries_channel_idx",
        "notification_deliveries_recipient_idx",
        "notification_deliveries_provider_idx",
        "notification_deliveries_idempotency_key_idx",
        "notification_deliveries_claimed_at_idx",
        "notification_deliveries_provider_reference_idx",
        "notification_deliveries_sent_at_idx",
        "notification_deliveries_failed_at_idx",
        "notification_deliveries_claimable_idx",
      ]) assert.equal(indexNames.has(indexName), true, `Missing index ${indexName}`);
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
    const secondReq = await adminRequest(payload);
    const unrelatedDiscount = await payload.create({
      collection: "discounts",
      data: {
        active: false,
        basisPoints: 1_000,
        code: `NOTIFICATION-MIGRATION-${randomUUID()}`,
        endsAt: new Date(Date.now() + 60_000).toISOString(),
        kind: "percentage",
        minSubtotal: 0,
        scope: "all",
        startsAt: new Date().toISOString(),
      },
      overrideAccess: false,
      req,
      user: req.user,
    });
    const updatedDiscount = await payload.update({
      collection: "discounts",
      data: { active: false, },
      id: unrelatedDiscount.id,
      overrideAccess: false,
      req,
      user: req.user,
    });
    assert.equal(updatedDiscount.id, unrelatedDiscount.id);
    const firstCustomer = await payload.create({
      collection: "customers",
      data: {
        firstName: "مشتری",
        lastName: "اول",
        phone: `+989${randomInt(100_000_000, 1_000_000_000)}`,
        status: "active",
      },
      overrideAccess: false,
      req,
      user: req.user,
    });
    const secondCustomer = await payload.create({
      collection: "customers",
      data: {
        firstName: "مشتری",
        lastName: "دوم",
        phone: `+989${randomInt(100_000_000, 1_000_000_000)}`,
        status: "active",
      },
      overrideAccess: false,
      req,
      user: req.user,
    });
    const order = await payload.create({
      collection: "orders",
      data: {
        customer: firstCustomer.id,
        customerSnapshot: {
          firstName: "مشتری",
          lastName: "اول",
          phone: firstCustomer.phone,
        },
        discountAmount: 0,
        finalAmount: 1_000,
        idempotencyKey: randomUUID(),
        number: `NOTIFY-${randomUUID()}`,
        paymentDeadline: new Date(Date.now() + 60_000).toISOString(),
        shippingAddressSnapshot: {
          addressLine: "خیابان تست",
          city: "تهران",
          plaque: "۱",
          postalCode: "1234567890",
          province: "تهران",
          recipientFirstName: "مشتری",
          recipientLastName: "اول",
          recipientPhone: firstCustomer.phone,
          unit: null,
        },
        shippingAmount: 0,
        shippingMethodSnapshot: {
          code: "test",
          deliveryEstimate: "یک روز",
          freeAbove: null,
          price: 0,
          title: "ارسال تست",
        },
        status: "shipped",
        subtotal: 1_000,
      },
      overrideAccess: false,
      req,
      user: req.user,
    });
    const commerceEvent = await payload.create({
      collection: "outbox-events",
      data: {
        aggregate: "order",
        aggregateId: String(order.id),
        nextAttemptAt: new Date().toISOString(),
        payload: { orderId: order.id, },
        status: "pending",
        type: "order.shipped",
      },
      overrideAccess: false,
      req,
      user: req.user,
    });
    const cacheEvent = await payload.create({
      collection: "outbox-events",
      data: {
        aggregate: "product",
        aggregateId: null,
        nextAttemptAt: new Date().toISOString(),
        payload: {
          action: "updated",
          affectedParents: [],
          entity: "product",
        },
        status: "pending",
        type: "cache.invalidate",
      },
      overrideAccess: false,
      req,
      user: req.user,
    });
    const {
      claimNotificationEvents,
      projectClaimedNotificationEvent,
    } = await import("../../jobs/notification-projector.task");
    const { claimOutboxDeliveryEvents, } = await import("../../jobs/outbox-delivery.task");
    const [notificationClaim, cacheClaim] = await Promise.all([
      claimNotificationEvents(req, "notification-worker"),
      claimOutboxDeliveryEvents(secondReq, "cache-worker")
    ]);
    assert.deepEqual(notificationClaim, [commerceEvent.id]);
    assert.deepEqual(cacheClaim, [cacheEvent.id]);
    assert.equal(await projectClaimedNotificationEvent(
      req, commerceEvent.id, "notification-worker"
    ), "delivered");
    let notifications = await payload.find({
      collection: "notifications",
      overrideAccess: true,
      pagination: false,
      where: { eventKey: { equals: `outbox:${commerceEvent.id}`, }, },
    });
    let deliveries = await payload.find({
      collection: "notification-deliveries",
      overrideAccess: true,
      pagination: false,
      where: { idempotencyKey: { equals: `outbox:${commerceEvent.id}:sms`, }, },
    });
    assert.equal(notifications.totalDocs, 1);
    assert.equal(deliveries.totalDocs, 1);

    await payload.update({
      collection: "outbox-events",
      data: {
        claimedAt: null,
        claimedBy: null,
        deliveredAt: null,
        nextAttemptAt: new Date().toISOString(),
        status: "pending",
      },
      id: commerceEvent.id,
      overrideAccess: true,
    });
    assert.deepEqual(await claimNotificationEvents(req, "replay-worker"), [commerceEvent.id]);
    assert.equal(await projectClaimedNotificationEvent(
      req, commerceEvent.id, "replay-worker"
    ), "delivered");
    notifications = await payload.find({
      collection: "notifications",
      overrideAccess: true,
      pagination: false,
      where: { eventKey: { equals: `outbox:${commerceEvent.id}`, }, },
    });
    deliveries = await payload.find({
      collection: "notification-deliveries",
      overrideAccess: true,
      pagination: false,
      where: { idempotencyKey: { equals: `outbox:${commerceEvent.id}:sms`, }, },
    });
    assert.equal(notifications.totalDocs, 1);
    assert.equal(deliveries.totalDocs, 1);

    const raw = new Client({ connectionString: testUrl.toString(), });
    await raw.connect();
    try {
      await raw.query(`
        CREATE FUNCTION fail_test_notification_delivery()
        RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN
          RAISE EXCEPTION 'test delivery failure';
        END;
        $$;
        CREATE TRIGGER fail_test_notification_delivery
          BEFORE INSERT ON notification_deliveries
          FOR EACH ROW EXECUTE FUNCTION fail_test_notification_delivery();
      `);
      const failingEvent = await payload.create({
        collection: "outbox-events",
        data: {
          aggregate: "order",
          aggregateId: String(order.id),
          nextAttemptAt: new Date().toISOString(),
          payload: { orderId: order.id, },
          status: "pending",
          type: "order.delivered",
        },
        overrideAccess: false,
        req,
        user: req.user,
      });
      assert.deepEqual(await claimNotificationEvents(req, "failure-worker"), [failingEvent.id]);
      assert.equal(await projectClaimedNotificationEvent(
        req, failingEvent.id, "failure-worker"
      ), "failed");
      const rolledBack = await payload.count({
        collection: "notifications",
        overrideAccess: true,
        where: { eventKey: { equals: `outbox:${failingEvent.id}`, }, },
      });
      assert.equal(rolledBack.totalDocs, 0);
      const failedEvent = await payload.findByID({
        collection: "outbox-events",
        id: failingEvent.id,
        overrideAccess: true,
      });
      assert.equal(failedEvent.status, "failed");
    } finally {
      await raw.query("DROP TRIGGER IF EXISTS fail_test_notification_delivery ON notification_deliveries");
      await raw.query("DROP FUNCTION IF EXISTS fail_test_notification_delivery()");
      await raw.end();
    }

    for (const staleProjection of ["success", "failure"] as const) {
      const raceEvent: OutboxEvent = await payload.create({
        collection: "outbox-events",
        data: {
          aggregate: "order",
          aggregateId: String(order.id),
          nextAttemptAt: new Date().toISOString(),
          payload: { orderId: order.id, },
          status: "pending",
          type: staleProjection === "success"
            ? "order.processing"
            : "order.cancelled",
        },
        overrideAccess: false,
        req,
        user: req.user,
      });
      const oldProjector = `old-projector-${staleProjection}`;
      assert.deepEqual(await claimNotificationEvents(req, oldProjector), [raceEvent.id]);
      const raceClient = new Client({ connectionString: testUrl.toString(), });
      await raceClient.connect();
      const advisoryKey = staleProjection === "success" ? 93_001 : 93_002;
      const table = staleProjection === "success"
        ? "notifications"
        : "notification_deliveries";
      const functionName = `pause_old_projector_${staleProjection}`;
      const triggerName = `pause_old_projector_${staleProjection}`;
      try {
        await raceClient.query("SELECT pg_advisory_lock($1)", [advisoryKey]);
        await raceClient.query(`
          CREATE FUNCTION ${functionName}()
          RETURNS trigger LANGUAGE plpgsql AS $$
          BEGIN
            PERFORM pg_advisory_xact_lock(${advisoryKey});
            ${staleProjection === "failure"
              ? "RAISE EXCEPTION 'old projector failure';"
              : ""}
            RETURN NEW;
          END;
          $$;
          CREATE TRIGGER ${triggerName}
            BEFORE INSERT ON ${table}
            FOR EACH ROW EXECUTE FUNCTION ${functionName}();
        `);
        const oldProjection = projectClaimedNotificationEvent(
          req,
          raceEvent.id,
          oldProjector,
        );
        const waiterDeadline = Date.now() + 10_000;
        let waiting = false;
        while (Date.now() < waiterDeadline) {
          const waiters = await raceClient.query<{ count: string }>(`
            SELECT count(*)::text AS count
            FROM pg_locks
            WHERE locktype = 'advisory' AND granted = false
          `);
          if (Number(waiters.rows[0]?.count ?? 0) > 0) {
            waiting = true;
            break;
          }
          await new Promise((resolve) => setTimeout(resolve, 20));
        }
        assert.equal(waiting, true);
        const newerDeliveredAt = new Date().toISOString();
        await payload.update({
          collection: "outbox-events",
          data: {
            claimedAt: null,
            claimedBy: null,
            deliveredAt: newerDeliveredAt,
            lastError: null,
            status: "delivered",
          },
          id: raceEvent.id,
          overrideAccess: true,
        });
        await raceClient.query("SELECT pg_advisory_unlock($1)", [advisoryKey]);
        assert.equal(await oldProjection, "skipped");
        const finalEvent: OutboxEvent = await payload.findByID({
          collection: "outbox-events",
          id: raceEvent.id,
          overrideAccess: true,
        });
        assert.equal(finalEvent.status, "delivered");
        assert.equal(finalEvent.deliveredAt, newerDeliveredAt);
        assert.equal(finalEvent.lastError, null);
        const rolledBackProjection: { totalDocs: number } = await payload.count({
          collection: "notifications",
          overrideAccess: true,
          where: { eventKey: { equals: `outbox:${raceEvent.id}`, }, },
        });
        assert.equal(rolledBackProjection.totalDocs, 0);
      } finally {
        await raceClient.query("SELECT pg_advisory_unlock($1)", [advisoryKey]);
        await raceClient.query(`DROP TRIGGER IF EXISTS ${triggerName} ON ${table}`);
        await raceClient.query(`DROP FUNCTION IF EXISTS ${functionName}()`);
        await raceClient.end();
      }
    }

    const secondNotification = await payload.create({
      collection: "notifications",
      data: {
        actionUrl: null,
        body: "اعلان مشتری دوم",
        customer: secondCustomer.id,
        eventKey: `manual:${randomUUID()}`,
        metadata: { internal: true, },
        order: null,
        readAt: null,
        title: "مشتری دوم",
        type: "order-placed",
      },
      overrideAccess: false,
      req,
      user: req.user,
    });
    const { notificationHandlers, } = await import("./notification.operations");
    const customerReq = await customerRequest(payload, firstCustomer.id);
    const operationErrors = new Proxy({}, {
      get: (_target, property) => () => new Error(String(property)),
    });
    const list = await notificationHandlers.listForCustomer({
      errors: operationErrors,
      input: { customerId: firstCustomer.id, page: 1, pageSize: 20, },
      req: customerReq,
    } as never);
    assert.equal(list.totalItems, 1);
    assert.equal("metadata" in list.items[0]!, false);
    assert.equal("customer" in list.items[0]!, false);
    assert.equal((list.items[0] as Record<string, unknown>).recipient, undefined);
    await assert.rejects(notificationHandlers.markRead({
      errors: operationErrors,
      input: {
        customerId: firstCustomer.id,
        notificationId: secondNotification.id,
      },
      req: customerReq,
    } as never), /FORBIDDEN/);
    assert.deepEqual(await notificationHandlers.unreadCount({
      errors: operationErrors,
      input: { customerId: firstCustomer.id, },
      req: customerReq,
    } as never), { count: 1, });
    const firstNotificationId = list.items[0]!.id;
    const marked = await notificationHandlers.markRead({
      errors: operationErrors,
      input: { customerId: firstCustomer.id, notificationId: firstNotificationId, },
      req: customerReq,
    } as never);
    assert.ok(marked.readAt);
    assert.deepEqual(await notificationHandlers.markAllRead({
      errors: operationErrors,
      input: { customerId: firstCustomer.id, },
      req: customerReq,
    } as never), { updatedCount: 0, });

    const delivery = deliveries.docs[0]!;
    const {
      claimSmsDeliveries,
      processClaimedSmsDelivery,
      recoverStaleSmsDeliveries,
    } = await import("../../jobs/sms-delivery.task");
    const [firstClaims, secondClaims] = await Promise.all([
      claimSmsDeliveries(req, "sms-worker-a"),
      claimSmsDeliveries(secondReq, "sms-worker-b")
    ]);
    assert.deepEqual([...firstClaims, ...secondClaims], [delivery.id]);
    const claimOwner = firstClaims.length === 1 ? "sms-worker-a" : "sms-worker-b";
    assert.equal(await processClaimedSmsDelivery(
      req,
      delivery.id,
      claimOwner,
      async () => new Response("secret +989121234567", { status: 503, }),
    ), "failed");
    let failedDelivery = await payload.findByID({
      collection: "notification-deliveries",
      id: delivery.id,
      overrideAccess: true,
    });
    assert.equal(failedDelivery.status, "pending");
    assert.equal(failedDelivery.lastError, "SMS_DELIVERY_HTTP_503");
    assert.doesNotMatch(failedDelivery.lastError ?? "", /secret|989121234567/u);

    await payload.update({
      collection: "notification-deliveries",
      data: {
        attempts: 5,
        claimedAt: new Date(Date.now() - 10 * 60_000).toISOString(),
        claimedBy: "crashed-worker",
        status: "processing",
      },
      id: delivery.id,
      overrideAccess: true,
    });
    assert.equal(await recoverStaleSmsDeliveries(req), 1);
    failedDelivery = await payload.findByID({
      collection: "notification-deliveries",
      id: delivery.id,
      overrideAccess: true,
    });
    assert.equal(failedDelivery.status, "failed");
    assert.ok(failedDelivery.failedAt);

    await payload.update({
      collection: "notification-deliveries",
      data: {
        attempts: 1,
        claimedAt: null,
        claimedBy: null,
        failedAt: null,
        nextAttemptAt: new Date().toISOString(),
        status: "pending",
      },
      id: delivery.id,
      overrideAccess: true,
    });
    assert.deepEqual(await claimSmsDeliveries(req, "sms-success"), [delivery.id]);
    assert.equal(req.transactionID, undefined);
    assert.equal(await processClaimedSmsDelivery(
      req,
      delivery.id,
      "sms-success",
      async () => {
        assert.equal(req.transactionID, undefined);
        return new Response(null, {
          headers: { "x-provider-reference": "provider-success", },
          status: 202,
        });
      },
    ), "sent");
    const sentDelivery = await payload.findByID({
      collection: "notification-deliveries",
      id: delivery.id,
      overrideAccess: true,
    });
    assert.equal(sentDelivery.status, "sent");
    assert.equal(sentDelivery.providerReference, "provider-success");

    const crashDelivery = await payload.create({
      collection: "notification-deliveries",
      data: {
        attempts: 0,
        channel: "sms",
        idempotencyKey: `crash:${randomUUID()}`,
        nextAttemptAt: new Date().toISOString(),
        notification: notifications.docs[0]!.id,
        provider: "commerce-http",
        recipient: firstCustomer.phone,
        status: "pending",
      },
      overrideAccess: false,
      req,
      user: req.user,
    });
    assert.deepEqual(await claimSmsDeliveries(req, "crashed-worker"), [crashDelivery.id]);
    await payload.update({
      collection: "notification-deliveries",
      data: { claimedAt: new Date(Date.now() - 10 * 60_000).toISOString(), },
      id: crashDelivery.id,
      overrideAccess: true,
    });
    assert.equal(await recoverStaleSmsDeliveries(req), 1);
    const recovered = await payload.findByID({
      collection: "notification-deliveries",
      id: crashDelivery.id,
      overrideAccess: true,
    });
    assert.equal(recovered.status, "pending");
    assert.equal(recovered.idempotencyKey, crashDelivery.idempotencyKey);

    for (const staleResponse of ["failure", "success"] as const) {
      const staleDelivery: NotificationDelivery = await payload.create({
        collection: "notification-deliveries",
        data: {
          attempts: 0,
          channel: "sms",
          idempotencyKey: `stale-${staleResponse}:${randomUUID()}`,
          nextAttemptAt: new Date().toISOString(),
          notification: notifications.docs[0]!.id,
          provider: "commerce-http",
          recipient: firstCustomer.phone,
          status: "pending",
        },
        overrideAccess: false,
        req,
        user: req.user,
      });
      const oldWorker = `old-${staleResponse}`;
      assert.deepEqual(await claimSmsDeliveries(req, oldWorker), [staleDelivery.id]);
      let releaseResponse!: () => void;
      let markFetchStarted!: () => void;
      const responseGate = new Promise<void>((resolve) => {
        releaseResponse = resolve;
      });
      const fetchStarted = new Promise<void>((resolve) => {
        markFetchStarted = resolve;
      });
      const oldAttempt = processClaimedSmsDelivery(
        req,
        staleDelivery.id,
        oldWorker,
        async () => {
          markFetchStarted();
          await responseGate;
          return staleResponse === "success"
            ? new Response(null, { status: 202, })
            : new Response("late failure", { status: 503, });
        },
      );
      await fetchStarted;
      const newerFinishedAt = new Date().toISOString();
      await payload.update({
        collection: "notification-deliveries",
        data: staleResponse === "failure"
          ? {
            claimedAt: null,
            claimedBy: null,
            lastError: null,
            sentAt: newerFinishedAt,
            status: "sent",
          }
          : {
            attempts: 5,
            claimedAt: null,
            claimedBy: null,
            failedAt: newerFinishedAt,
            lastError: "NEWER_WORKER_TERMINAL",
            status: "failed",
          },
        id: staleDelivery.id,
        overrideAccess: true,
      });
      releaseResponse();
      assert.equal(await oldAttempt, "skipped");
      const finalDelivery: NotificationDelivery = await payload.findByID({
        collection: "notification-deliveries",
        id: staleDelivery.id,
        overrideAccess: true,
      });
      if (staleResponse === "failure") {
        assert.equal(finalDelivery.status, "sent");
        assert.equal(finalDelivery.sentAt, newerFinishedAt);
        assert.equal(finalDelivery.lastError, null);
      } else {
        assert.equal(finalDelivery.status, "failed");
        assert.equal(finalDelivery.failedAt, newerFinishedAt);
        assert.equal(finalDelivery.lastError, "NEWER_WORKER_TERMINAL");
        assert.equal(finalDelivery.sentAt, null);
      }
    }
  } finally {
    if (payload) await closePayload(payload);
    if (created) await admin.query(`DROP DATABASE "${databaseName}"`);
    await admin.end();
  }
});
