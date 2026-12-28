import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { textOf } from "../../../test/dashboard-fixtures";
import { type OrderToPrint, PrintedOrder } from "./_print-order.comp";

type Receipt = OrderToPrint["receipt"];

const receipt: Receipt = {
  address: {
    addressLine: "خیابان آزادی",
    city: "ری",
    fullAddress: "خیابان آزادی، پلاک 12",
    phone: "+989121234567",
    plaque: "12",
    postalCode: "1234567890",
    province: "تهران",
    receiverName: "علی رضایی",
    recipientFirstName: "علی",
    recipientLastName: "رضایی",
    recipientPhone: "+989121234567",
    unit: null,
  },
  buyer: { name: "سارا احمدی", phone: "+989351112233" },
  createdAt: "2026-12-23T11:00:00.000Z",
  discountAmount: 100_000,
  finalAmount: 1_270_000,
  lines: [
    { id: 1, lineTotal: 800_000, quantity: 2, sku: "MUG-W", title: "ماگ", unitPrice: 400_000, variantTitle: "سفید" },
    { id: 2, lineTotal: 400_000, quantity: 1, sku: "MUG-B", title: "ماگ", unitPrice: 400_000, variantTitle: "مشکی" },
  ],
  number: "NXO-00000007",
  paidAt: "2026-12-23T11:05:00.000Z",
  refunds: [],
  seller: { name: "فروشگاه نمونه", phone: "02188776655" },
  shippingAmount: 60_000,
  shippingMethod: { deliveryEstimate: "۳ روز", paymentMode: "prepaid", provider: "post", title: "پست پیشتاز" },
  subtotal: 1_200_000,
  taxAmount: 110_000,
  taxIncludedInPrices: false,
};

const paper = (kind: "invoice" | "packing-slip", change: Partial<Receipt> = {}, status: OrderToPrint["status"] = "paid") => (
  renderToStaticMarkup(<PrintedOrder kind={kind} order={{ receipt: { ...receipt, ...change }, status }} />)
    .replace(/<style>.*?<\/style>/su, "")
);

const UNPAID = "این سفارش پرداخت نشده است.";

void test("the packing slip has what a packer needs", () => {
  const html = paper("packing-slip");
  const text = textOf(html);

  assert.ok(text.includes("برگه بسته‌بندی"));
  assert.ok(html.includes('<bdi dir="ltr">NXO-00000007</bdi>'));
  assert.ok(text.includes("۲ دی ۱۴۰۵"), text);
  for (const code of ["MUG-W", "MUG-B"]) assert.ok(html.includes(`<bdi dir="ltr">${code}</bdi>`), code);
  assert.ok(text.includes("|علی رضایی|"), text);
  assert.ok(html.includes('<bdi dir="ltr">۰۹۱۲ ۱۲۳ ۴۵۶۷</bdi>'), html);
  assert.ok(text.includes("تهران، ری، خیابان آزادی، پلاک ۱۲"), text);
  assert.ok(html.includes('<bdi dir="ltr">۱۲۳۴۵۶۷۸۹۰</bdi>'));
  assert.ok(text.includes("پست پیشتاز"));
  assert.ok(text.includes("|تعداد کل:| ۳|"), text);
  // One box to tick on each line.
  assert.equal(html.split("<tr").length - 1, 1 + receipt.lines.length);
  assert.equal(html.split("1.5px solid").length - 1, receipt.lines.length);
});

void test("the packing slip has no price, whatever the order holds", () => {
  const html = paper("packing-slip", { refunds: [{ amount: 90_000, transferredAt: null }] });
  const text = textOf(html);

  for (const word of ["تومان", "قیمت", "مبلغ", "تخفیف", "مالیات", "بازگشت"]) assert.equal(text.includes(word), false, word);
  for (const amount of ["۴۰۰٬۰۰۰", "۸۰۰٬۰۰۰", "۱٬۲۰۰٬۰۰۰", "۱٬۲۷۰٬۰۰۰", "۶۰٬۰۰۰", "۱۱۰٬۰۰۰", "۱۰۰٬۰۰۰", "۹۰٬۰۰۰"]) {
    assert.equal(text.includes(amount), false, amount);
  }
});

void test("the invoice names the shop, the buyer and the receiver, and lists every amount", () => {
  const html = paper("invoice");
  const text = textOf(html);

  assert.ok(text.includes("فروشگاه نمونه"));
  assert.ok(html.includes('<bdi dir="ltr">۰۲۱۸۸۷۷۶۶۵۵</bdi>'), html);
  assert.ok(text.includes("سارا احمدی") && text.includes("علی رضایی"));
  assert.ok(html.includes('<bdi dir="ltr">۰۹۳۵ ۱۱۱ ۲۲۳۳</bdi>'));
  assert.ok(text.includes("|۲|۴۰۰٬۰۰۰|۸۰۰٬۰۰۰|"), text);
  assert.ok(text.includes("|جمع کالاها|۱٬۲۰۰٬۰۰۰ تومان|تخفیف|− ۱۰۰٬۰۰۰ تومان|هزینه ارسال|۶۰٬۰۰۰ تومان|"), text);
  assert.ok(text.includes("|مالیات بر ارزش افزوده|۱۱۰٬۰۰۰ تومان|مبلغ نهایی|۱٬۲۷۰٬۰۰۰ تومان|"), text);
  assert.equal(text.includes("بازگشت وجه"), false);
  assert.equal(text.includes(UNPAID), false);
  // A simple invoice: it claims to be nothing more.
  for (const word of ["رسمی", "مودیان", "شناسه مالیاتی"]) assert.equal(text.includes(word), false, word);
});

void test("the invoice has no row for a discount or a tax that the order does not have", () => {
  const text = textOf(paper("invoice", { discountAmount: 0, taxAmount: 0 }));

  assert.equal(text.includes("تخفیف"), false);
  assert.equal(text.includes("مالیات"), false);
});

void test("a tax inside the prices says that it is not added again", () => {
  assert.ok(textOf(paper("invoice", { taxAmount: 100_000, taxIncludedInPrices: true }))
    .includes("|مالیات بر ارزش افزوده (داخل قیمت‌ها حساب شده است)|۱۰۰٬۰۰۰ تومان|"));
});

void test("the shipping says who takes the money for it", () => {
  const withMode = (paymentMode: Receipt["shippingMethod"]["paymentMode"]) => textOf(paper("invoice", {
    shippingAmount: 0,
    shippingMethod: { ...receipt.shippingMethod, paymentMode },
  }));

  assert.ok(withMode("prepaid").includes("|هزینه ارسال|رایگان|"));
  assert.ok(withMode(null).includes("|هزینه ارسال|رایگان|"));
  assert.ok(withMode("pay-on-delivery").includes("|هزینه ارسال|پرداخت هنگام تحویل|"));
});

void test("each refund stands below the total with its date, and the total stays", () => {
  const text = textOf(paper("invoice", {
    refunds: [{ amount: 300_000, transferredAt: "2026-12-26T08:30:00.000Z" }, { amount: 50_000, transferredAt: null }],
  }));

  assert.ok(
    text.includes("|مبلغ نهایی|۱٬۲۷۰٬۰۰۰ تومان|بازگشت وجه در ۵ دی ۱۴۰۵|۳۰۰٬۰۰۰ تومان|بازگشت وجه|۵۰٬۰۰۰ تومان|"),
    text,
  );
});

void test("both papers of an unpaid order say that it is not paid", () => {
  for (const kind of ["invoice", "packing-slip"] as const) {
    assert.ok(textOf(paper(kind, { paidAt: null }, "pending-payment")).includes(UNPAID), kind);
  }
});

void test("both papers of a closed order say so, and a paid one is not called unpaid", () => {
  for (const kind of ["invoice", "packing-slip"] as const) {
    const cancelled = textOf(paper(kind, {}, "cancelled"));

    assert.ok(cancelled.includes("این سفارش لغو شده است."), kind);
    assert.equal(cancelled.includes(UNPAID), false, kind);
    assert.ok(textOf(paper(kind, { paidAt: null }, "cancelled")).includes(UNPAID), kind);
    assert.ok(textOf(paper(kind, { paidAt: null }, "expired")).includes("مهلت پرداخت تمام شده و سفارش بسته شده است."), kind);
  }
});
