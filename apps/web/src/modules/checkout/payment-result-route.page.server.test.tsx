import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

type ModuleMocker = {
  module: (specifier: string, factory: () => Record<string, unknown>) => void;
};

// "bun:test" is loaded through a variable so the web tsconfig needs no Bun types.
const bunTestSpecifier = "bun:test";
const { mock } = (await import(bunTestSpecifier)) as { mock: ModuleMocker };

// The page confirms a success with the server session; the tests inject what the shop has stored instead.
mock.module("server-only", () => ({}));

const warnings: { event: unknown; message: string }[] = [];

// Bun shares module mocks across test files, so the server door keeps its real exports; only the warn log is
// replaced, to count it.
const realServer = await import("@/shared/lib/server");

mock.module("@/shared/lib/server", () => ({
  ...realServer,
  logWebWarn: (fields: { event: unknown }, _error: unknown, message: string) => {
    warnings.push({ event: fields.event, message });
  },
}));

const { PaymentResult } = await import("./payment-result-route.page.server");

const refund = "مبلغ به‌صورت خودکار به حساب شما برمی‌گردد.";

// Literal rows of the P05-T6 table: tone is the alert role (danger alerts, the rest are polite status).
const rows: {
  description: string;
  query: Record<string, string>;
  role: "alert" | "status";
  title: string;
}[] = [
  {
    description:
      "سفارش شما ثبت شده و وضعیت پرداخت آن در حساب کاربری به‌روزرسانی شد.",
    query: { outcome: "succeeded" },
    role: "status",
    title: "پرداخت با موفقیت تأیید شد",
  },
  {
    description:
      "پرداخت لغو شد یا در درگاه کامل نشد. از صفحه سفارش می‌توانید دوباره تلاش کنید.",
    query: { outcome: "cancelled" },
    role: "alert",
    title: "پرداخت انجام نشد",
  },
  {
    description:
      "درگاه پرداخت این تراکنش را تأیید نکرد. از صفحه سفارش می‌توانید دوباره تلاش کنید.",
    query: { outcome: "failed" },
    role: "alert",
    title: "پرداخت تأیید نشد",
  },
  {
    description:
      "نتیجه تا چند دقیقه دیگر در صفحه سفارش دیده می‌شود. لطفاً دوباره پرداخت نکنید.",
    query: { outcome: "pending" },
    role: "status",
    title: "پرداخت در حال بررسی است",
  },
  {
    description: `مهلت پرداخت این سفارش تمام شده بود. ${refund}`,
    query: { outcome: "rejected", reason: "order-expired" },
    role: "alert",
    title: "پرداخت ثبت نشد",
  },
  {
    description: `این سفارش لغو شده بود. ${refund}`,
    query: { outcome: "rejected", reason: "order-cancelled" },
    role: "alert",
    title: "پرداخت ثبت نشد",
  },
  {
    description: `این سفارش قبلاً پرداخت شده است. ${refund}`,
    query: { outcome: "rejected", reason: "order-already-paid" },
    role: "alert",
    title: "پرداخت ثبت نشد",
  },
  {
    description: `مبلغ پرداخت با مبلغ سفارش یکسان نبود. ${refund}`,
    query: { outcome: "rejected", reason: "amount-mismatch" },
    role: "alert",
    title: "پرداخت ثبت نشد",
  },
  {
    description: `نشست پرداخت منقضی شده بود. ${refund}`,
    query: { outcome: "rejected" },
    role: "alert",
    title: "پرداخت ثبت نشد",
  },
  {
    description: `اگر مبلغی از حساب شما کم شده و سفارش پرداخت‌شده نیست، ${refund}`,
    query: { outcome: "invalid" },
    role: "status",
    title: "نتیجه پرداخت مشخص نشد",
  },
];

type LoadPayment = NonNullable<Parameters<typeof PaymentResult>[0]["loadPayment"]>;

const paid: LoadPayment = async () => ({ customOrderNumber: null, paid: true });

const pendingTitle = "پرداخت در حال بررسی است";
const successTitle = "پرداخت با موفقیت تأیید شد";
const unknownTitle = "نتیجه پرداخت مشخص نشد";

async function render(query: Record<string, string>, loadPayment: LoadPayment = paid) {
  return renderToStaticMarkup(
    await PaymentResult({ loadPayment, searchParams: Promise.resolve(query) }),
  );
}

for (const row of rows) {
  test(`result page for ${JSON.stringify(row.query)} shows its row of the table`, async () => {
    const html = await render(row.query);

    assert.match(html, /<h1[^>]*class="[^"]*type-page-title[^"]*"[^>]*>/);
    assert.ok(html.includes(`>${row.title}</h1>`), row.title);
    assert.ok(html.includes(row.description), row.description);
    assert.match(html, new RegExp(`role="${row.role}"`));
  });
}

test("a paid order takes the filled event mark; a failed one its status tint", async () => {
  assert.match(await render({ outcome: "succeeded" }), /\bbg-event\b/);
  assert.match(await render({ outcome: "failed" }), /\btone-danger\b/);
  assert.doesNotMatch(await render({ outcome: "failed" }), /\bbg-event\b/);
});

test("a known order links to that order, an unknown one to the order list", async () => {
  const known = await render({ orderId: "42", outcome: "succeeded" });
  const unknown = await render({ outcome: "succeeded" });

  assert.match(known, /href="\/profile\/orders\/42"/);
  assert.match(known, /مشاهده سفارش</);
  assert.match(unknown, /href="\/profile\/orders"/);
  assert.match(unknown, /مشاهده سفارش‌ها/);
  assert.match(known, /href="\/shop"/);
  assert.match(known, /بازگشت به فروشگاه/);
});

const successQueries: Record<string, string>[] = [
  { orderId: "42", outcome: "succeeded", target: "order" },
  { customOrderId: "42", outcome: "succeeded", purpose: "deposit", target: "custom-order" },
  { customOrderId: "42", outcome: "succeeded", purpose: "balance", target: "custom-order" },
];

test("an address that says succeeded shows no success when the shop does not know the payment", async () => {
  for (const query of [...successQueries, { outcome: "succeeded" }]) {
    const html = await render(query, async () => null);

    assert.ok(html.includes(`>${unknownTitle}</h1>`));
    assert.ok(!html.includes(successTitle));
    assert.doesNotMatch(html, /\bbg-event\b/);
  }
});

test("an order that is not paid shows its payment as pending", async () => {
  for (const query of successQueries) {
    const html = await render(query, async () => ({ customOrderNumber: "NXC-00000042", paid: false }));

    assert.ok(html.includes(`>${pendingTitle}</h1>`));
    assert.ok(!html.includes(successTitle));
  }
});

test("a payment that cannot be read is pending, keeps the order link and warns once", async () => {
  for (const failure of [new Error("ECONNRESET"), { code: "INTERNAL_SERVER_ERROR" }]) {
    warnings.length = 0;
    const html = await render(
      { customOrderId: "42", outcome: "succeeded", purpose: "balance", target: "custom-order" },
      async () => {
        throw failure;
      },
    );

    assert.ok(html.includes(`>${pendingTitle}</h1>`));
    assert.match(html, /href="\/profile\/custom-orders\/42"/);
    assert.deepEqual(warnings.map(({ event }) => event), ["payment.result_confirmation.failed"]);
  }
});

test("only a succeeded address asks the shop", async () => {
  let calls = 0;
  const load: LoadPayment = async () => {
    calls += 1;

    return { customOrderNumber: null, paid: true };
  };

  for (const outcome of ["cancelled", "error", "failed", "pending", "rejected"]) {
    await render({ orderId: "42", outcome, target: "order" }, load);
  }
  assert.equal(calls, 0);
  await render({ orderId: "42", outcome: "succeeded", target: "order" }, load);
  assert.equal(calls, 1);
});

test("a paid custom order is named by its number", async () => {
  const html = await render(
    { customOrderId: "42", outcome: "succeeded", purpose: "deposit", target: "custom-order" },
    async () => ({ customOrderNumber: "NXC-00000042", paid: true }),
  );

  assert.ok(html.includes("بیعانهٔ سفارش NXC-00000042 پرداخت شد؛ تولید پس از بررسی طرح آغاز می‌شود."));
  assert.match(html, /href="\/profile\/custom-orders\/42"/);
});

test("a malformed purpose keeps the custom-order link with the copy that names no purpose", async () => {
  for (const purpose of [undefined, "", "full", "DEPOSIT"]) {
    const query: Record<string, string> = { customOrderId: "42", outcome: "succeeded", target: "custom-order" };

    if (purpose !== undefined) query.purpose = purpose;
    const html = await render(query);

    assert.ok(html.includes("سفارش شما ثبت شده و وضعیت پرداخت آن در حساب کاربری به‌روزرسانی شد."));
    assert.doesNotMatch(html, /بیعانهٔ|باقی‌ماندهٔ سفارش/);
    assert.match(html, /href="\/profile\/custom-orders\/42"/);
    assert.match(html, /مشاهدهٔ سفارش</);
  }

  const withoutId = await render({ outcome: "succeeded", purpose: "x", target: "custom-order" });

  assert.match(withoutId, /href="\/profile\/custom-orders"/);
  assert.match(withoutId, /مشاهدهٔ سفارش‌های اختصاصی/);
});
