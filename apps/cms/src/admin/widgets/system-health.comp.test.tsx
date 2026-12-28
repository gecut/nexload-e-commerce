import assert from "node:assert/strict";
import test from "node:test";

import { captureLogs } from "@repo/observability/testing";

import { createWidgetProps, renderCard, textOf } from "../../../test/dashboard-fixtures";
import { readSystemHealth } from "./_system-health.service";
import { SystemHealthWidget } from "./system-health.comp";

type CountCall = { collection: string; overrideAccess?: boolean; req: { user: unknown }; where: object };

type OwnRequest = { query?: { depth?: number } };

const SMS_ON = { credit: { readAt: "2026-12-23T11:00:00.000Z", value: 12_000 }, enabled: true };

const CREDIT = "اعتبار پیامک: ۱۲٬۰۰۰ ریال|آخرین بررسی: ۲ دی ۱۴۰۵، ۱۴:۳۰";

/** A shop with these SMS settings, and as many faults in a collection as `faults` says. */
const shopWith = (settings: object, faults: Record<string, number> = {}) => ({
  count: async ({ collection }: CountCall) => ({ totalDocs: faults[collection] ?? 0 }),
  findGlobal: async () => settings,
});

const cardOf = async (shop: object) => renderCard(await SystemHealthWidget(createWidgetProps("admin", shop)));

void test("each fault is counted in its own window, with the rights of the admin", async () => {
  const calls: object[] = [];
  const { req } = createWidgetProps("admin", {
    ...shopWith(SMS_ON),
    count: async ({ req: ownRequest, ...call }: CountCall) => {
      // The cards share the request of the page, and Payload writes to the one it gets.
      assert.notEqual(ownRequest, req);
      calls.push({ ...call, user: ownRequest.user });

      return { totalDocs: calls.length };
    },
  });

  assert.deepEqual(await readSystemHealth(req, new Date("2026-12-23T12:00:00Z")), {
    credit: 12_000,
    creditReadAt: "2026-12-23T11:00:00.000Z",
    failedSms: 1,
    smsEnabled: true,
    stuckPayments: 3,
    unusualPayments: 2,
  });
  assert.deepEqual(calls, [
    {
      collection: "sms-messages",
      overrideAccess: false,
      user: req.user,
      where: { status: { equals: "failed" }, updatedAt: { greater_than_equal: "2026-12-22T12:00:00.000Z" } },
    },
    {
      collection: "payment-settlements",
      overrideAccess: false,
      user: req.user,
      where: { createdAt: { greater_than_equal: "2026-11-23T20:30:00.000Z" }, kind: { in: ["late", "mismatch"] } },
    },
    {
      collection: "payment-events",
      overrideAccess: false,
      user: req.user,
      where: {
        createdAt: { less_than: "2026-12-23T11:50:00.000Z" },
        dispatchedAt: { exists: false },
        name: { equals: "onInvoicePaid" },
      },
    },
  ]);
});

void test("reading the SMS settings leaves the request of the widget as it was", async () => {
  const { req } = createWidgetProps("admin", {
    ...shopWith(SMS_ON),
    // Payload writes the depth of a call into the request it gets.
    findGlobal: async (call: { req: OwnRequest }) => {
      call.req.query = { ...call.req.query, depth: 0 };

      return SMS_ON;
    },
  });
  const before = { ...req };

  await readSystemHealth(req);

  assert.deepEqual({ ...req }, before);
});

void test("without a fault the card shows the credit and says that nothing is wrong", async () => {
  assert.equal(textOf(await cardOf(shopWith(SMS_ON))), `|پیامک و پرداخت|${CREDIT}|مشکلی دیده نشد.|`);
});

void test("a fault shows only its own row", async () => {
  const rows = [
    ["sms-messages", "پیامک ناموفق در ۲۴ ساعت گذشته"],
    ["payment-settlements", "پرداخت دیرهنگام یا با مبلغ نادرست در ۳۰ روز گذشته"],
    ["payment-events", "پرداختی که هنوز روی سفارش ثبت نشده است"],
  ] as const;

  for (const [collection, title] of rows) {
    const html = await cardOf(shopWith(SMS_ON, { [collection]: 1_200 }));

    assert.equal(textOf(html), `|پیامک و پرداخت|${CREDIT}|${title}|۱٬۲۰۰|`);
  }
});

void test("with SMS off the card says so, keeps the credit, and never says that nothing is wrong", async () => {
  const off = "ارسال پیامک خاموش است. فقط کد ورود و خبر تغییر رمز یا شماره مشتری فرستاده می‌شود.";

  assert.equal(
    textOf(await cardOf(shopWith({ ...SMS_ON, enabled: false }))),
    `|پیامک و پرداخت|${CREDIT}|${off}|`,
  );
  assert.equal(
    textOf(await cardOf(shopWith({ ...SMS_ON, enabled: false }, { "payment-events": 1 }))),
    `|پیامک و پرداخت|${CREDIT}|${off}|پرداختی که هنوز روی سفارش ثبت نشده است|۱|`,
  );
});

void test("a credit that was never read, or whose last read failed, is no zero and not all is well", async () => {
  const never = await cardOf(shopWith({ enabled: true }));
  const failed = await cardOf(shopWith({ credit: { ...SMS_ON.credit, value: null }, enabled: true }));

  assert.equal(textOf(never), "|پیامک و پرداخت|اعتبار پیامک: خوانده نشده است|");
  assert.equal(
    textOf(failed),
    "|پیامک و پرداخت|اعتبار پیامک: خوانده نشده است|آخرین بررسی: ۲ دی ۱۴۰۵، ۱۴:۳۰|",
  );
});

void test("a used up credit is a zero, and not all is well", async () => {
  const html = await cardOf(shopWith({ ...SMS_ON, credit: { ...SMS_ON.credit, value: 0 } }));

  assert.equal(textOf(html), "|پیامک و پرداخت|اعتبار پیامک: ۰ ریال|آخرین بررسی: ۲ دی ۱۴۰۵، ۱۴:۳۰|");
});

void test("an employee who asks for the card by its slug gets nothing, no read and no log line", async () => {
  const capture = captureLogs("cms", "trace");
  let reads = 0;
  const read = async () => { reads += 1; };

  assert.equal(await SystemHealthWidget(createWidgetProps("employee", { count: read, findGlobal: read })), null);
  assert.equal(reads, 0);
  assert.equal(capture.lines.length, 0);
});

void test("a failed read leaves the title and one sentence, and one log line", async () => {
  const reject = () => Promise.reject(new Error("table locked"));

  // One read, and all of them at once.
  for (const failure of [{ count: reject }, { findGlobal: reject }, { count: reject, findGlobal: reject }]) {
    const capture = captureLogs("cms", "trace");
    const html = await cardOf({ ...shopWith(SMS_ON), ...failure });

    assert.equal(textOf(html), "|پیامک و پرداخت|این بخش خوانده نشد. صفحه را دوباره باز کنید.|");
    assert.deepEqual(capture.records().map(({ event, widget }) => [event, widget]), [
      ["admin.widget.failed", "system-health"],
    ]);
  }
});
