import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

type ModuleMocker = {
  module: (specifier: string, factory: () => Record<string, unknown>) => void;
};

// "bun:test" is loaded through a variable so the web tsconfig needs no Bun types.
const bunTestSpecifier = "bun:test";
const { mock } = (await import(bunTestSpecifier)) as { mock: ModuleMocker };

// The page reads the custom-order number with the server session; the tests inject the loader instead.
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

async function render(
  query: Record<string, string>,
  loadCustomOrderNumber?: (customOrderId: number) => Promise<string | null>,
) {
  return renderToStaticMarkup(
    await PaymentResult({ loadCustomOrderNumber, searchParams: Promise.resolve(query) }),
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

test("custom-order succeeded shows the order number when available and falls back without it when signed out or not found", async () => {
  const withNumber = await render(
    { customOrderId: "42", outcome: "succeeded", purpose: "deposit", target: "custom-order" },
    async (id) => (id === 42 ? "NXC-00000042" : null),
  );

  assert.ok(withNumber.includes("بیعانهٔ سفارش NXC-00000042 پرداخت شد؛ تولید پس از بررسی طرح آغاز می‌شود."));
  assert.match(withNumber, /href="\/profile\/custom-orders\/42"/);

  const withoutNumber = await render(
    { customOrderId: "42", outcome: "succeeded", purpose: "deposit", target: "custom-order" },
    async () => null,
  );

  assert.ok(withoutNumber.includes("بیعانهٔ سفارش پرداخت شد؛ تولید پس از بررسی طرح آغاز می‌شود."));
  assert.doesNotMatch(withoutNumber, /NXC-00000042/);
});

test("a failed custom-order number lookup falls back to the copy without the number and warns once", async () => {
  for (const failure of [new Error("ECONNRESET"), { code: "INTERNAL_SERVER_ERROR" }, new TypeError("boom")]) {
    warnings.length = 0;
    const html = await render(
      { customOrderId: "42", outcome: "succeeded", purpose: "balance", target: "custom-order" },
      async () => {
        throw failure;
      },
    );

    assert.ok(html.includes("باقی‌ماندهٔ سفارش پرداخت شد؛ سفارش برای ارسال آماده می‌شود."));
    assert.match(html, /href="\/profile\/custom-orders\/42"/);
    assert.equal(warnings.length, 1);
    assert.equal(warnings[0]?.event, "custom-order.number_lookup.failed");
  }
});

test("a successful or empty lookup logs nothing, and only a succeeded result reads the number", async () => {
  warnings.length = 0;
  let calls = 0;
  const load = async () => {
    calls += 1;

    return null;
  };

  await render({ customOrderId: "42", outcome: "succeeded", purpose: "deposit", target: "custom-order" }, load);
  await render({ customOrderId: "42", outcome: "failed", purpose: "deposit", target: "custom-order" }, load);

  assert.equal(calls, 1);
  assert.equal(warnings.length, 0);
});

test("a malformed purpose keeps the custom-order link with the copy that names no purpose", async () => {
  let calls = 0;
  const load = async () => {
    calls += 1;

    return "NXC-00000042";
  };

  for (const purpose of [undefined, "", "full", "DEPOSIT"]) {
    const query: Record<string, string> = { customOrderId: "42", outcome: "succeeded", target: "custom-order" };

    if (purpose !== undefined) query.purpose = purpose;
    const html = await render(query, load);

    assert.ok(html.includes("سفارش شما ثبت شده و وضعیت پرداخت آن در حساب کاربری به‌روزرسانی شد."));
    assert.doesNotMatch(html, /بیعانهٔ|باقی‌ماندهٔ سفارش/);
    assert.match(html, /href="\/profile\/custom-orders\/42"/);
    assert.match(html, /مشاهدهٔ سفارش</);
  }
  assert.equal(calls, 0);

  const withoutId = await render({ outcome: "succeeded", purpose: "x", target: "custom-order" }, load);

  assert.match(withoutId, /href="\/profile\/custom-orders"/);
  assert.match(withoutId, /مشاهدهٔ سفارش‌های اختصاصی/);
});
