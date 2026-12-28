import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import type { OrderReceipt } from "./_api.types";

import { ReceiptActions } from "./_receipt-actions.comp.client";
import { OrderReceiptSheet } from "./_receipt.comp";

const receipt: OrderReceipt = {
  address: {
    city: "تهران",
    fullAddress: "خیابان آزادی، کوچه یکم",
    phone: "09121111111",
    postalCode: "1234567890",
    province: "تهران",
    receiverName: "رضا کریمی",
  },
  buyer: { name: "مریم رضایی", phone: "09120000000" },
  createdAt: "2026-12-20T08:00:00.000Z",
  discountAmount: 20_000,
  finalAmount: 230_000,
  lines: [
    {
      id: 1,
      lineTotal: 200_000,
      quantity: 2,
      sku: "HAT-1",
      title: "کلاه",
      unitPrice: 100_000,
      variantTitle: "آبی",
    },
  ],
  number: "NX-1405-0042",
  paidAt: "2026-12-21T08:00:00.000Z",
  refunds: [],
  seller: { name: "فروشگاه نمونه", phone: null },
  shippingAmount: 50_000,
  shippingMethod: {
    deliveryEstimate: "۲ روز",
    paymentMode: "prepaid",
    provider: "post",
    title: "پست پیشتاز",
  },
  subtotal: 200_000,
  taxAmount: 0,
  taxIncludedInPrices: true,
} as unknown as OrderReceipt;

const render = (props: Partial<Parameters<typeof OrderReceiptSheet>[0]> = {}) =>
  renderToStaticMarkup(
    <OrderReceiptSheet isCancelled={false} receipt={receipt} {...props} />,
  );

test("the receipt names the shop, the order, the buyer, the receiver, each line and the total", () => {
  const html = render();

  for (const text of [
    "فروشگاه نمونه",
    "NX-1405-0042",
    "مریم رضایی",
    "رضا کریمی",
    "خیابان آزادی",
    "HAT-1",
    "۲۰۰٬۰۰۰",
    "۲۳۰٬۰۰۰",
  ]) {
    assert.ok(html.includes(text), text);
  }
});

test("the paper is a portrait A4 sheet, and the table keeps its columns on it", () => {
  const html = render();

  assert.match(html, /<style>@page \{[^}]*size: A4 portrait/);
  assert.match(html, /<table class="[^"]*\bprint:table\b/);
  assert.match(html, /<caption class="[^"]*\bprint:table-caption\b/);
  assert.match(html, /<thead class="[^"]*\bprint:not-sr-only\b/);
  assert.match(
    html,
    /<tr class="[^"]*\bbreak-inside-avoid\b[^"]*\bprint:table-row\b/,
  );
});

test("the way back and the print button stay off the paper", () => {
  const html = renderToStaticMarkup(
    <ReceiptActions orderHref="/profile/orders/7" />,
  );

  assert.match(html, /^<nav[^>]*class="[^"]*\bprint:hidden\b/);
  assert.match(html, /href="\/profile\/orders\/7"/);
});

test("a cancelled order says so on its receipt", () => {
  assert.doesNotMatch(render(), /لغو شده/);
  assert.match(render({ isCancelled: true }), /لغو شده/);
});

test("money that went back stands below the total", () => {
  const html = render({
    receipt: {
      ...receipt,
      refunds: [{ amount: 70_000, transferredAt: "2026-12-25T08:00:00.000Z" }],
    },
  });

  assert.ok(html.indexOf("مبلغ نهایی") < html.indexOf("۷۰٬۰۰۰"));
  assert.ok(!render().includes("بازگشت وجه"));
});

test("the caption fills the width of a phone, where the table is a block", () => {
  // As a table caption it would shrink to its longest word there, one word to a line.
  assert.match(render(), /<caption class="[^"]*(?<![\w:-])block(?![\w-])/);
});

test("mobile numbers read the way customers write them", () => {
  const html = render({
    receipt: {
      ...receipt,
      address: { ...receipt.address, phone: "+989121111111" },
      buyer: { ...receipt.buyer, phone: "+989120000000" },
      seller: { ...receipt.seller, phone: "+989122222222" },
    },
  });

  assert.ok(html.includes("09121111111"));
  assert.ok(html.includes("09120000000"));
  assert.ok(html.includes("09122222222"));
  assert.ok(!html.includes("+98"));
});
