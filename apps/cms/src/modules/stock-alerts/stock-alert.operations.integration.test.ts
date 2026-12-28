import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { after, before, test } from "node:test";

import { createLocalReq } from "payload";

import type { Customer, SmsSetting } from "../../generated/payload-types";

import {
  createFixtureCustomer,
  createFixtureVariant,
  customerAssertionHeaders,
  fixtureOperationErrors,
  fixtureServiceUser,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const operation = undefined as never;
const errors = fixtureOperationErrors as never;

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const { stockAlertHandlers } = await import("./stock-alert.operations");
  const { stockAlertsOffered } = await import("./offer.service");
  let previous: SmsSetting;

  const setSms = (enabled: boolean, backInStock: boolean) => database.updateGlobal({
    slug: "sms-settings",
    data: { enabled, events: { backInStock: { enabled: backInStock } } },
    overrideAccess: true,
  });

  async function reqOf(customer: Pick<Customer, "id">, sessionVersion = 1): Promise<PayloadRequest> {
    const req = await createLocalReq({ context: { skipRevalidate: true } }, database);

    req.headers = await customerAssertionHeaders(customer.id, sessionVersion);
    req.user = fixtureServiceUser() as unknown as PayloadRequest["user"];

    return req;
  }

  const soldOut = () => createFixtureVariant(database, { published: true, stockQuantity: 0 });

  const ask = async (customer: Customer, variantId: number | string) => (await stockAlertHandlers.create({
    errors, input: { customerId: customer.id, variantId }, operation, req: await reqOf(customer),
  })).variantIds;

  const cancel = async (customer: Customer, variantId: number | string) => (await stockAlertHandlers.remove({
    errors, input: { customerId: customer.id, variantId }, operation, req: await reqOf(customer),
  })).variantIds;

  const list = async (customer: Customer) => (await stockAlertHandlers.list({
    errors, input: { customerId: customer.id }, operation, req: await reqOf(customer),
  })).variantIds;

  const rowsOf = async (customer: Customer) => (await database.find({
    collection: "stock-alerts",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    where: { customer: { equals: customer.id } },
  })).docs;

  before(async () => {
    previous = await database.findGlobal({ slug: "sms-settings", depth: 0, overrideAccess: true });
    await setSms(true, true);
  });

  after(async () => {
    await database.updateGlobal({
      slug: "sms-settings", data: { enabled: previous.enabled, events: previous.events }, overrideAccess: true,
    });
  });

  test("a customer asks for sold-out models, sees only their own and cancels one", async () => {
    const [customer, other] = [await createFixtureCustomer(database), await createFixtureCustomer(database)];
    const [first, second] = [await soldOut(), await soldOut()];

    assert.deepEqual(await ask(customer, first.id), [first.id]);
    assert.deepEqual(await ask(customer, second.id), [first.id, second.id]);
    assert.deepEqual(await list(other), []);
    assert.deepEqual(await cancel(other, first.id), []);
    assert.deepEqual(await cancel(customer, first.id), [second.id]);
    assert.deepEqual(await list(customer), [second.id]);
    assert.deepEqual(await cancel(customer, first.id), [second.id]);
    assert.deepEqual(await cancel(customer, "no-id"), [second.id]);
    assert.deepEqual(await cancel(customer, String(second.id)), []);
  });

  test("asking again while waiting keeps the place in the queue and the next attempt", async () => {
    const customer = await createFixtureCustomer(database);
    const { id } = await soldOut();

    await ask(customer, id);
    const [row] = await rowsOf(customer);
    const nextAttemptAt = new Date(Date.now() + 60_000).toISOString();

    assert.ok(row);
    await database.update({ collection: "stock-alerts", data: { nextAttemptAt }, id: row.id, overrideAccess: true });
    await ask(customer, id);
    const [again, ...more] = await rowsOf(customer);

    assert.ok(again);
    assert.equal(again.requestedAt, row.requestedAt);
    assert.equal(again.nextAttemptAt, nextAttemptAt);
    assert.deepEqual(more, []);
  });

  for (const status of ["notified", "cancelled"] as const) {
    test(`asking again after "${status}" uses the same row with a new place in the queue`, async () => {
      const customer = await createFixtureCustomer(database);
      const { id } = await soldOut();
      const requestedAt = "2026-01-01T00:00:00.000Z";

      await ask(customer, id);
      const [row] = await rowsOf(customer);

      assert.ok(row);
      await database.update({
        collection: "stock-alerts",
        data: { nextAttemptAt: requestedAt, notifiedAt: requestedAt, requestedAt, status },
        id: row.id,
        overrideAccess: true,
      });
      assert.deepEqual(await list(customer), []);
      assert.deepEqual(await ask(customer, id), [id]);
      const [again, ...more] = await rowsOf(customer);

      assert.ok(again);
      assert.equal(again.id, row.id);
      assert.ok(again.requestedAt > requestedAt);
      assert.equal(again.notifiedAt, null);
      assert.equal(again.nextAttemptAt, null);
      assert.deepEqual(more, []);
    });
  }

  test("a model that can be bought now is refused", async () => {
    const customer = await createFixtureCustomer(database);
    const { id } = await createFixtureVariant(database, { published: true, stockQuantity: 1 });

    await assert.rejects(ask(customer, id), { code: "CONFLICT", data: { reason: "in-stock" } });
    assert.deepEqual(await rowsOf(customer), []);
  });

  test("a model that is unknown, switched off or not published does not exist for a customer", async () => {
    const customer = await createFixtureCustomer(database);
    const off = await createFixtureVariant(database, { active: false, published: false, stockQuantity: 0 });
    const draft = await createFixtureVariant(database, { stockQuantity: 0 });

    for (const id of [off.id, draft.id, 2_000_000_000, "no-id"]) await assert.rejects(ask(customer, id), { code: "NOT_FOUND" });
  });

  test("while the shop does not send this SMS, alerts are neither offered nor saved, but can be cancelled", async () => {
    const customer = await createFixtureCustomer(database);
    const [waiting, wanted] = [await soldOut(), await soldOut()];

    await ask(customer, waiting.id);
    try {
      for (const [enabled, backInStock] of [[false, true], [true, false]] as const) {
        await setSms(enabled, backInStock);
        assert.equal(await stockAlertsOffered(await reqOf(customer)), false);
        await assert.rejects(ask(customer, wanted.id), { code: "CONFLICT", data: { reason: "not-offered" } });
      }
      assert.deepEqual(await cancel(customer, waiting.id), []);
    } finally {
      await setSms(true, true);
    }
    assert.equal(await stockAlertsOffered(await reqOf(customer)), true);
  });

  test("a customer waits for thirty models at most, also with parallel requests", async () => {
    const customer = await createFixtureCustomer(database);
    const variantIds: number[] = [];

    for (let index = 0; index < 32; index += 1) variantIds.push((await soldOut()).id);
    for (const variantId of variantIds.slice(0, 29)) await ask(customer, variantId);
    const results = await Promise.allSettled(variantIds.slice(29).map((variantId) => ask(customer, variantId)));

    assert.equal(results.filter(({ status }) => status === "fulfilled").length, 1);
    assert.equal((await list(customer)).length, 30);
    // One of the thirty again is no thirty-first.
    assert.equal((await ask(customer, variantIds[0] ?? 0)).length, 30);
    await assert.rejects(
      ask(customer, (await soldOut()).id),
      { code: "CONFLICT", data: { reason: "too-many" } },
    );
    await cancel(customer, variantIds[0] ?? 0);
    assert.equal((await ask(customer, (await soldOut()).id)).length, 30);
  });

  test("one customer asks twice for one model at the same moment: one row", async () => {
    const customer = await createFixtureCustomer(database);
    const { id } = await soldOut();

    await Promise.all([ask(customer, id), ask(customer, id)]);
    assert.equal((await rowsOf(customer)).length, 1);
  });

  test("a cancellation during the message leaves the alert notified", async () => {
    const { sendWaitingAlerts } = await import("./send.job");
    const customer = await createFixtureCustomer(database);
    const variant = await soldOut();
    const hooks = database.collections["sms-messages"].config.hooks.afterChange;
    let cancelled: ReturnType<typeof cancel> | undefined;
    // The job holds the row now. The cancellation reads it as waiting and has to wait for the job.
    const cancelMeanwhile = async () => {
      cancelled ??= cancel(customer, variant.id);
      await new Promise((resolve) => { setTimeout(resolve, 150); });
    };

    // The job looks at every waiting row, also at those of other tests.
    await database.update({
      collection: "stock-alerts", data: { status: "cancelled" }, overrideAccess: true, where: { status: { equals: "waiting" } },
    });
    await ask(customer, variant.id);
    await database.update({
      collection: "product-variants", context: { skipRevalidate: true }, data: { stockQuantity: 1 }, id: variant.id, overrideAccess: true,
    });
    hooks.push(cancelMeanwhile);
    try {
      await sendWaitingAlerts(await reqOf(customer));
    } finally {
      hooks.splice(hooks.indexOf(cancelMeanwhile), 1);
    }
    assert.deepEqual(await cancelled, []);
    const [row] = await rowsOf(customer);

    assert.equal(row?.status, "notified");
    assert.ok(row.notifiedAt);
  });

  test("each operation needs the session of the customer", async () => {
    const [customer, other] = [await createFixtureCustomer(database), await createFixtureCustomer(database)];
    const { id: variantId } = await soldOut();
    const asOther = { errors, input: { customerId: customer.id, variantId }, operation };

    for (const handler of ["create", "list", "remove"] as const) {
      await assert.rejects(stockAlertHandlers[handler]({ ...asOther, req: await reqOf(other) }), { code: "FORBIDDEN" });
      await assert.rejects(stockAlertHandlers[handler]({ ...asOther, req: await reqOf(customer, 2) }), { code: "UNAUTHORIZED" });
    }
  });
}
