import type { staffOrderViewSchema } from "@repo/contracts/cms";
import type { z } from "zod";

import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import type { PanelRefusal } from "@/shared/ui/staff-panel.hook";

import { textOf } from "../../../test/dashboard-fixtures";
import { OrderPanelView } from "./_panel-view.comp";

type StaffOrderView = z.output<typeof staffOrderViewSchema>;
type Refund = StaffOrderView["refunds"][number];
type Status = StaffOrderView["order"]["status"];

const noop = () => {};

const baseView: StaffOrderView = {
  actions: ["processing"],
  events: [],
  order: {
    availableActions: [],
    createdAt: "2026-12-23T11:00:00.000Z",
    finalAmount: 1_250_000,
    id: 7,
    number: "NXO-00000007",
    status: "paid",
    trackingCode: null,
    trackingUrl: null,
  },
  receiver: {
    address: "تهران، ری، خیابان آزادی، پلاک 12",
    mobile: "+989121234567",
    name: "سارا احمدی",
    postalCode: "1234567890",
  },
  refunds: [],
  trackingRequired: false,
};

const pendingRefund: Refund = {
  amount: 1_250_000,
  cause: "order-cancelled",
  destination: { cardNumber: "6037991234567893", holderName: "سارا احمدی", sheba: "IR820540102680020817909002" },
  hasDestination: true,
  id: 3,
  status: "pending",
  transferReference: null,
  transferredAt: null,
};

type State = { blocked?: string; isAdmin?: boolean; refusal?: PanelRefusal };

const draw = (view: Partial<StaffOrderView> = {}, { blocked, isAdmin = false, refusal }: State = {}) => renderToStaticMarkup(
  <OrderPanelView
    blocked={blocked ?? null}
    busy={false}
    dismiss={noop}
    isAdmin={isAdmin}
    refusal={refusal ?? null}
    run={async () => true}
    view={{ ...baseView, ...view }}
  />,
);

/** The view of an order in another status, with what the server offers there. */
const inStatus = (status: Status, order: Partial<StaffOrderView["order"]> = {}) => ({
  ...baseView.order,
  status,
  ...order,
});

const buttonsOf = (html: string) => [...html.matchAll(/<button[^>]*>(?<text>[^<]*)<\/button>/gu)].map(({ groups }) => groups?.text);
const INVOICE = "چاپ فاکتور";
const PAPERS = ["چاپ برگه بسته‌بندی", INVOICE];
const countOf = (html: string, text: string) => html.split(text).length - 1;

void test("an employee sees the next step of a paid order, its button and who may cancel", () => {
  const html = draw();

  assert.ok(html.includes("مبلغ پرداخت شده است. آماده‌سازی را شروع کنید."));
  assert.deepEqual(buttonsOf(html), ["شروع آماده‌سازی", ...PAPERS]);
  assert.match(html, /<button[^>]*class="[^"]*panel-button--main[^"]*"[^>]*>شروع آماده‌سازی</u);
  assert.ok(html.includes("برای لغو این سفارش به مدیر بگویید."));
  assert.equal(html.includes("گیرنده"), false);
  assert.match(html, /status-label--waiting[^>]*>پرداخت‌شده</u);
});

void test("an admin may cancel a paid order and needs no line about it", () => {
  const html = draw({ actions: ["processing", "cancel"] }, { isAdmin: true });

  assert.deepEqual(buttonsOf(html), ["شروع آماده‌سازی", ...PAPERS, "لغو سفارش"]);
  assert.equal(html.includes("به مدیر بگویید"), false);
});

void test("the parcel needs the receiver, and the code only when the shipping method has one", () => {
  const packing = { actions: ["shipped"] as StaffOrderView["actions"], order: inStatus("processing") };
  const withCode = draw({ ...packing, trackingRequired: true });
  const withoutCode = draw(packing);

  for (const html of [withCode, withoutCode]) {
    assert.ok(html.includes("سارا احمدی") && html.includes("0912 123 4567"));
    assert.deepEqual(buttonsOf(html), ["ثبت ارسال", ...PAPERS]);
  }
  assert.ok(textOf(withCode).includes("|کد رهگیری|"));
  assert.equal(withoutCode.includes("<input"), false);
});

void test("no other status shows the receiver", () => {
  for (const status of ["pending-payment", "paid", "shipped", "delivered", "cancelled", "expired"] as const) {
    assert.equal(draw({ order: inStatus(status) }).includes("گیرنده"), false, status);
  }
});

void test("a shipped order has the link of the carrier and the correction of its code", () => {
  const order = inStatus("shipped", { trackingCode: "1234-AB", trackingUrl: "https://example.com/?code=1234-AB" });
  const html = draw({ actions: ["delivered", "set-tracking-code"], order });

  assert.deepEqual(buttonsOf(html), ["ثبت تحویل", ...PAPERS, "اصلاح کد رهگیری"]);
  assert.match(html, /<a [^>]*href="https:\/\/example\.com\/\?code=1234-AB"[^>]*rel="noreferrer"[^>]*>پیگیری مرسوله</u);

  const readOnly = draw({ actions: ["delivered"], order });

  assert.deepEqual(buttonsOf(readOnly), ["ثبت تحویل", ...PAPERS]);
  assert.ok(readOnly.includes("پیگیری مرسوله"));
});

void test("the link of the carrier waits for the shipping", () => {
  const stored = { trackingCode: "1234-AB", trackingUrl: "https://example.com/?code=1234-AB" };

  for (const status of ["pending-payment", "paid", "processing", "shipped", "delivered", "cancelled", "expired"] as const) {
    const isSent = status === "shipped" || status === "delivered";

    assert.equal(draw({ actions: [], order: inStatus(status, stored) }).includes("پیگیری مرسوله"), isSent, status);
  }
});

void test("a parcel without a code, such as a pickup, has no code to correct", () => {
  assert.deepEqual(buttonsOf(draw({ actions: ["delivered", "set-tracking-code"], order: inStatus("shipped") })), ["ثبت تحویل", ...PAPERS]);
});

void test("every order has an invoice, and one that nobody will pack has no packing slip", () => {
  for (const status of ["pending-payment", "paid", "processing", "shipped", "delivered"] as const) {
    assert.deepEqual(buttonsOf(draw({ actions: [], order: inStatus(status) })), PAPERS, status);
  }
  for (const status of ["cancelled", "expired"] as const) {
    assert.deepEqual(buttonsOf(draw({ actions: [], order: inStatus(status) })), [INVOICE], status);
  }
});

void test("no paper stands on the page before somebody asks for one", () => {
  assert.equal(draw().includes("print-sheet"), false);
});

void test("the server decides about the main button, not the status", () => {
  const html = draw({ actions: [], order: inStatus("processing"), trackingRequired: true });

  assert.deepEqual(buttonsOf(html), PAPERS);
  assert.equal(html.includes("<input"), false);
});

void test("unsaved changes of the form stop every button, and the cards say why", () => {
  const blocked = "اول تغییرهای فرم را ذخیره کنید.";
  const html = draw({ actions: ["processing", "cancel"], refunds: [pendingRefund] }, { blocked, isAdmin: true });
  const id = /<span id="(?<id>[^"]+)">اول تغییرهای فرم/u.exec(html)?.groups?.id;

  assert.equal(countOf(html, 'role="alert"'), 1);
  assert.equal(countOf(html, blocked), 2, "the first card and the refund card");
  assert.ok(textOf(html).includes(`|بازگشت وجه|${blocked}|`), textOf(html));
  assert.equal(buttonsOf(html).length, 6);
  assert.equal(countOf(html, 'aria-disabled="true"'), 6);
  assert.ok(id);
  assert.equal(countOf(html, `aria-describedby="${id}"`), 6);
  // Nothing waits in the card of a closed refund.
  assert.equal(countOf(draw({ refunds: [{ ...pendingRefund, status: "rejected" }] }, { blocked, isAdmin: true }), blocked), 1);
});

void test("unsaved changes do not hide a refusal", () => {
  const html = draw({}, { blocked: "اول ذخیره کنید.", refusal: { place: "main", text: "انجام نشد." } });

  assert.ok(textOf(html).includes("|اول ذخیره کنید.| انجام نشد.|"), textOf(html));
});

void test("a refusal without a block on the screen stands in the first card", () => {
  for (const place of ["main", "print", "cancel", "tracking", "refund-3-settle", "refund-3-reject"]) {
    const html = draw({}, { refusal: { place, text: "انجام نشد." } });

    assert.equal(countOf(html, "انجام نشد."), 1, place);
  }
});

void test("a refused settlement stands once, beside its button", () => {
  const html = draw(
    { order: inStatus("cancelled"), refunds: [pendingRefund] },
    { isAdmin: true, refusal: { place: "refund-3-settle", text: "ثبت نشد." } },
  );

  assert.equal(countOf(html, "ثبت نشد."), 1);
  assert.match(textOf(html), /\|ثبت نشد\.\|ثبت واریز\|/u);
});

void test("a refused rejection without its open question stands in the first card", () => {
  const html = draw(
    { order: inStatus("cancelled"), refunds: [pendingRefund] },
    { isAdmin: true, refusal: { place: "refund-3-reject", text: "رد نشد." } },
  );

  assert.equal(countOf(html, "رد نشد."), 1);
  assert.ok(html.indexOf("رد نشد.") < html.indexOf(">بازگشت وجه</h2>"));
});

void test("only an admin sees a refund card, and only when there is a refund", () => {
  assert.equal(draw({ order: inStatus("cancelled"), refunds: [pendingRefund] }).includes("بازگشت وجه"), false);
  assert.equal(draw({ order: inStatus("cancelled") }, { isAdmin: true }).includes("بازگشت وجه"), false);
});

void test("an open refund says what to pay, to which account, and takes the transfer", () => {
  const html = draw({ order: inStatus("cancelled"), refunds: [pendingRefund] }, { isAdmin: true });
  const text = textOf(html);

  assert.ok(text.includes("|مبلغ|۱٬۲۵۰٬۰۰۰ تومان|علت|لغو سفارش|وضعیت|در انتظار واریز|"), text);
  assert.ok(html.includes("پایین همین صفحه، ثبت کنید."));
  assert.ok(text.includes("|حساب مشتری برای بازگشت وجه|"));
  assert.ok(html.includes('<bdi dir="ltr">IR82 0540 1026 8002 0817 9090 02</bdi>'), html);
  assert.ok(html.includes('<bdi dir="ltr">6037 9912 3456 7893</bdi>'), html);
  assert.ok(text.includes("|شماره پیگیری واریز|") && text.includes("|تاریخ واریز|"));
  assert.ok(text.includes("|اگر خالی بماند، تاریخ امروز ثبت می‌شود.|"));
  assert.ok(text.includes("|بعد از ثبت، دیگر نمی‌توانید آن را تغییر دهید.|"));
  assert.deepEqual(buttonsOf(html), [INVOICE, "ثبت واریز", "رد بازگشت وجه"]);
});

void test("with two open refunds, each box and button belongs to a named amount", () => {
  const html = draw({ refunds: [pendingRefund, { ...pendingRefund, amount: 90_000, id: 4 }] }, { isAdmin: true });
  const names = [...html.matchAll(/<div [^>]*aria-labelledby="(?<id>[^"]+)"[^>]*>/gu)].map(({ 0: tag, groups }) => [
    tag.includes('role="group"'),
    html.split(`id="${groups?.id}"`)[1]?.split("</dd>")[0]?.replace(/^[^>]*>/u, "").replaceAll(/<[^>]*>/gu, " ").trim(),
  ]);

  assert.deepEqual(names, [[true, "مبلغ  ۱٬۲۵۰٬۰۰۰ تومان"], [true, "مبلغ  ۹۰٬۰۰۰ تومان"]]);
});

void test("an open refund without an account says whom to call", () => {
  const destination = { cardNumber: null, holderName: null, sheba: null };
  const html = draw({ refunds: [{ ...pendingRefund, destination, hasDestination: false }] }, { isAdmin: true });

  assert.ok(html.includes("مشتری هنوز شماره شبا یا کارت نداده است. با او تماس بگیرید."));
});

void test("a paid refund shows its receipt and takes nothing more", () => {
  const paid: Refund = {
    ...pendingRefund,
    destination: null,
    status: "paid",
    transferReference: "8842",
    transferredAt: "2026-12-24T08:30:00.000Z",
  };
  const html = draw({ order: inStatus("cancelled"), refunds: [paid] }, { isAdmin: true });

  assert.ok(textOf(html).includes("|واریزشده|شماره پیگیری واریز|8842|تاریخ واریز|۳ دی ۱۴۰۵|"), textOf(html));
  assert.ok(html.includes('<bdi dir="ltr">8842</bdi>'));
  assert.equal(html.includes("<input"), false);
  assert.deepEqual(buttonsOf(html), [INVOICE]);
});

void test("the history names each event, and a corrected code with the code", () => {
  const event = { actorName: "علی رضایی", actorType: "staff", createdAt: "2026-12-24T08:30:00.000Z" } as const;
  const html = draw({
    events: [
      { ...event, metadata: {}, type: "shipped" },
      { ...event, metadata: { correction: true, trackingCode: "1234-AB" }, type: "shipped" },
    ],
  });

  assert.match(html, /<strong>ارسال سفارش<\/strong><\/p>/u);
  assert.match(html, /<strong>اصلاح کد رهگیری<\/strong><bdi dir="ltr">1234-AB<\/bdi>/u);
});
