import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { randomInt } from "node:crypto";
import { after, before, beforeEach, test } from "node:test";

import { createLocalReq } from "payload";

import { normalizeIranMobile } from "@nexload-sdk/persian";

import type { Customer, ProductVariant, SmsSetting } from "../../generated/payload-types";

import { createFixtureCustomer, createFixtureVariant } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const HOUR_MS = 60 * 60_000;
const context = { skipRevalidate: true };

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const { sendWaitingAlerts } = await import("./send.job");
  let previous: SmsSetting;

  const newReq = (): Promise<PayloadRequest> => createLocalReq({ context }, database);

  const setSms = (settings: { dailyLimitPerPhone?: number; enabled?: boolean; event?: boolean } = {}) => (
    database.updateGlobal({
      slug: "sms-settings",
      data: {
        dailyLimitPerPhone: settings.dailyLimitPerPhone ?? 10,
        enabled: settings.enabled ?? true,
        events: { backInStock: { enabled: settings.event ?? true } },
      },
      overrideAccess: true,
    })
  );

  const run = async (now = new Date()) => sendWaitingAlerts(await newReq(), now);

  const setStock = (variant: ProductVariant, stockQuantity: number) => database.update({
    collection: "product-variants", context, data: { stockQuantity }, id: variant.id, overrideAccess: true,
  });

  /** A customer who waits since so many minutes. */
  async function waiting(variant: ProductVariant, minutes = 5, customer?: Customer): Promise<{ customer: Customer; id: number }> {
    const owner = customer ?? await createFixtureCustomer(database);
    const { id } = await database.create({
      collection: "stock-alerts",
      data: {
        customer: owner.id,
        requestedAt: new Date(Date.now() - minutes * 60_000).toISOString(),
        status: "waiting",
        variant: variant.id,
      },
      overrideAccess: true,
    });

    return { customer: owner, id };
  }

  const alert = (id: number) => database.findByID({ collection: "stock-alerts", depth: 0, id, overrideAccess: true });
  const statuses = async (alerts: { id: number }[]) => Promise.all(alerts.map(async ({ id }) => (await alert(id)).status));

  async function messagesTo(customer: Customer) {
    const { docs } = await database.find({
      collection: "sms-messages",
      depth: 0,
      overrideAccess: true,
      pagination: false,
      where: {
        and: [{ receptor: { equals: normalizeIranMobile(customer.phone) } }, { template: { equals: "back-in-stock" } }],
      },
    });

    return docs;
  }

  /** Other messages that the phone got today. */
  async function otherMessages(customer: Customer, count: number): Promise<void> {
    for (let index = 0; index < count; index += 1) {
      await database.create({
        collection: "sms-messages",
        data: {
          claims: 0, heldTries: 0, mode: "queued", receptor: normalizeIranMobile(customer.phone) ?? "", status: "sent",
          template: "order-placed", tries: 0,
        },
        overrideAccess: true,
      });
    }
  }

  const published = (stockQuantity: number) => createFixtureVariant(database, { published: true, stockQuantity });

  before(async () => {
    previous = await database.findGlobal({ slug: "sms-settings", depth: 0, overrideAccess: true });
  });

  // The job looks at every waiting row, also at those of other tests.
  const cancelEverything = () => database.update({
    collection: "stock-alerts", data: { status: "cancelled" }, overrideAccess: true, where: { status: { equals: "waiting" } },
  });

  beforeEach(async () => {
    await cancelEverything();
    await setSms();
  });

  after(async () => {
    await cancelEverything();
    await database.updateGlobal({
      slug: "sms-settings",
      data: { dailyLimitPerPhone: previous.dailyLimitPerPhone, enabled: previous.enabled, events: previous.events },
      overrideAccess: true,
    });
  });

  test("a model that is back calls the customer once, however often the job runs", async () => {
    const variant = await published(0);
    const { customer, id } = await waiting(variant);

    assert.deepEqual(await run(), { failed: 0, scanned: 0, sent: 0 });
    await setStock(variant, 3);
    assert.deepEqual(await run(), { failed: 0, scanned: 1, sent: 1 });
    assert.deepEqual(await run(), { failed: 0, scanned: 0, sent: 0 });
    const row = await alert(id);

    assert.equal(row.status, "notified");
    assert.ok(row.notifiedAt);
    assert.deepEqual((await messagesTo(customer)).map(({ tokens }) => tokens), [
      { token: "-", token10: "محصول آزمایشی", token20: "پیش‌فرض" },
    ]);
  });

  test("a run sends no more messages than units in stock, the longest waiting first", async () => {
    const variant = await published(2);
    const alerts = [await waiting(variant, 10), await waiting(variant, 30), await waiting(variant, 20), await waiting(variant, 5)];

    assert.equal((await run()).sent, 2);
    assert.deepEqual(await statuses(alerts), ["waiting", "notified", "notified", "waiting"]);
    assert.equal((await run()).sent, 2);
    assert.deepEqual(await statuses(alerts), ["notified", "notified", "notified", "notified"]);
  });

  test("runs at the same moment send no message twice and stay within the stock", async () => {
    const variant = await published(3);
    const alerts: Awaited<ReturnType<typeof waiting>>[] = [];

    for (let index = 0; index < 8; index += 1) alerts.push(await waiting(variant, 30 - index));
    const runs = await Promise.all([run(), run(), run()]);
    const counts = await Promise.all(alerts.map(async ({ customer }) => (await messagesTo(customer)).length));

    assert.equal(runs.reduce((total, { sent }) => total + sent, 0), 3);
    assert.deepEqual(counts, [1, 1, 1, 0, 0, 0, 0, 0]);
  });

  test("a run that starts while another one is busy does nothing", async () => {
    const variant = await published(2);
    const alerts = [await waiting(variant, 30), await waiting(variant, 20), await waiting(variant, 10)];
    const hooks = database.collections["sms-messages"].config.hooks.afterChange;
    const second: unknown[] = [];
    // The first message is out by then, so without the lock this run would call the third customer.
    const runAgain = async () => { second.push(second.length === 1 ? await run() : null); };

    hooks.push(runAgain);
    try {
      assert.equal((await run()).sent, 2);
    } finally {
      hooks.splice(hooks.indexOf(runAgain), 1);
    }
    assert.deepEqual(second, [null, { failed: 0, scanned: 0, sent: 0 }]);
    assert.deepEqual(await statuses(alerts), ["notified", "notified", "waiting"]);
  });

  test("when the stock is gone after the first message, the second one is not sent", async () => {
    const variant = await published(2);
    const alerts = [await waiting(variant, 20), await waiting(variant, 10)];
    const hooks = database.collections["sms-messages"].config.hooks.afterChange;
    // Somebody buys everything while the first message is queued.
    const buyEverything = async () => { await setStock(variant, 0); };

    hooks.push(buyEverything);
    try {
      assert.equal((await run()).sent, 1);
    } finally {
      hooks.splice(hooks.indexOf(buyEverything), 1);
    }
    assert.deepEqual(await statuses(alerts), ["notified", "waiting"]);
    assert.equal((await run()).sent, 0);
    await setStock(variant, 1);
    assert.equal((await run()).sent, 1);
  });

  test("a model that is switched off or not published calls nobody until it is on sale", async () => {
    const off = await published(5);
    const draft = await createFixtureVariant(database, { stockQuantity: 5 });
    const alerts = [await waiting(off), await waiting(draft)];

    await database.update({ collection: "product-variants", context, data: { active: false }, id: off.id, overrideAccess: true });
    assert.equal((await run()).sent, 0);
    assert.deepEqual(await statuses(alerts), ["waiting", "waiting"]);
    await database.update({ collection: "product-variants", context, data: { active: true }, id: off.id, overrideAccess: true });
    assert.equal((await run()).sent, 1);
  });

  test("while SMS is off everybody keeps waiting, and hears about it afterwards", async () => {
    const { customer, id } = await waiting(await published(1));

    for (const off of [{ enabled: false }, { event: false }]) {
      await setSms(off);
      assert.deepEqual(await run(), { failed: 0, scanned: 0, sent: 0 });
    }
    const row = await alert(id);

    assert.equal(row.status, "waiting");
    assert.equal(row.nextAttemptAt, null);
    await setSms();
    assert.equal((await run()).sent, 1);
    assert.equal((await messagesTo(customer)).length, 1);
  });

  test("a phone with half of its daily limit used waits an hour and does not hold up the others", async () => {
    const variant = await published(1);
    const [busy, next] = [await waiting(variant, 20), await waiting(variant, 10)];

    await otherMessages(busy.customer, 5);
    const before = Date.now();

    assert.deepEqual(await run(), { failed: 0, scanned: 1, sent: 0 });
    const row = await alert(busy.id);

    assert.equal(row.status, "waiting");
    assert.ok(Date.parse(row.nextAttemptAt ?? "") >= before + HOUR_MS);
    assert.equal((await run()).sent, 1);
    assert.deepEqual(await statuses([busy, next]), ["waiting", "notified"]);

    // Within the hour the row is not even looked at. After it, the limit still holds; a day later it does not.
    assert.equal((await run()).scanned, 0);
    assert.deepEqual(await run(new Date(Date.now() + HOUR_MS + 60_000)), { failed: 0, scanned: 1, sent: 0 });
    assert.equal((await run(new Date(Date.now() + 25 * HOUR_MS))).sent, 1);
  });

  test("alerts alone never use more than half of the daily limit", async () => {
    const customer = await createFixtureCustomer(database);

    await setSms({ dailyLimitPerPhone: 5 });
    for (let index = 0; index < 4; index += 1) await waiting(await published(1), 10, customer);
    await run();
    await run();
    assert.equal((await messagesTo(customer)).length, 2);
  });

  test("with a daily limit of one, an alert can still be sent", async () => {
    const { customer } = await waiting(await published(1));

    await setSms({ dailyLimitPerPhone: 1 });
    await run();
    assert.equal((await messagesTo(customer)).length, 1);
  });

  test("a cancelled alert is not sent", async () => {
    const { customer, id } = await waiting(await published(1));

    await database.update({ collection: "stock-alerts", data: { status: "cancelled" }, id, overrideAccess: true });
    assert.equal((await run()).sent, 0);
    assert.deepEqual(await messagesTo(customer), []);
  });

  test("a customer who asks again after the message gets another one", async () => {
    const { customer, id } = await waiting(await published(1));

    await run();
    await database.update({
      collection: "stock-alerts", data: { notifiedAt: null, status: "waiting" }, id, overrideAccess: true,
    });
    await run();
    assert.equal((await messagesTo(customer)).length, 2);
  });

  test("a blocked customer gets no message", async () => {
    const { customer, id } = await waiting(await published(1));

    await database.update({ collection: "customers", context, data: { status: "disabled" }, id: customer.id, overrideAccess: true });
    assert.equal((await run()).scanned, 0);
    assert.equal((await alert(id)).status, "waiting");
  });

  test("one alert that fails leaves no message, waits an hour and lets the next one through", async () => {
    const variant = await published(1);
    const [broken, next] = [await waiting(variant, 20), await waiting(variant, 10)];
    const hooks = database.collections["sms-messages"].config.hooks.afterChange;
    const fail = () => Promise.reject(new Error("QUEUE_BROKEN"));

    hooks.push(fail);
    try {
      assert.deepEqual(await run(), { failed: 1, scanned: 1, sent: 0 });
    } finally {
      hooks.splice(hooks.indexOf(fail), 1);
    }
    assert.deepEqual(await messagesTo(broken.customer), []);
    assert.ok((await alert(broken.id)).nextAttemptAt);
    assert.equal((await run()).sent, 1);
    assert.deepEqual(await statuses([broken, next]), ["waiting", "notified"]);
  });

  test("a large restock of one model does not hold up the other models", async () => {
    const [popular, rare] = [await published(100), await published(1)];

    for (let index = 0; index < 55; index += 1) await waiting(popular, 1_000 + randomInt(0, 100));
    const late = await waiting(rare, 1);

    assert.equal((await run()).sent, 50);
    assert.equal((await alert(late.id)).status, "notified");
  });
}
