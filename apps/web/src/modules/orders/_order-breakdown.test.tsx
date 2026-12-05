import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { OrderBreakdown } from "./_order-breakdown";

// Literal fixtures: the breakdown reads only the order detail contract.
const plain = {
  discountAmount: 0,
  discountSnapshot: null,
  finalAmount: 1_080_000,
  shippingAmount: 80_000,
  shippingMethod: { paymentMode: "prepaid" as const },
  subtotal: 1_000_000,
  taxAmount: 0,
  taxIncludedInPrices: false,
};

function labels(html: string): string[] {
  return [...html.matchAll(/<dt[^>]*>([^<]+)/g)].map((found) =>
    (found[1] ?? "").trim(),
  );
}

test("a plain order lists subtotal, shipping and final amount only", () => {
  const html = renderToStaticMarkup(<OrderBreakdown order={plain} />);

  assert.deepEqual(labels(html), ["جمع کالاها", "هزینه ارسال", "مبلغ نهایی"]);
  assert.ok(html.includes("۸۰٬۰۰۰"));
  assert.ok(html.includes("۱٬۰۸۰٬۰۰۰"));
});

test("discount and VAT rows appear only when above zero", () => {
  const html = renderToStaticMarkup(
    <OrderBreakdown
      order={{
        ...plain,
        discountAmount: 100_000,
        finalAmount: 1_061_000,
        taxAmount: 81_000,
      }}
    />,
  );

  assert.deepEqual(labels(html), [
    "جمع کالاها",
    "تخفیف",
    "هزینه ارسال",
    "مالیات بر ارزش افزوده",
    "مبلغ نهایی",
  ]);
  assert.ok(html.includes("۱۰۰٬۰۰۰"));
  assert.ok(html.includes("۸۱٬۰۰۰"));
});

test("a pay-on-delivery order shows the delivery payment note instead of a shipping amount", () => {
  const html = renderToStaticMarkup(
    <OrderBreakdown
      order={{
        ...plain,
        finalAmount: 1_000_000,
        shippingAmount: 0,
        shippingMethod: { paymentMode: "pay-on-delivery" },
      }}
    />,
  );

  assert.ok(html.includes("هزینه ارسال"));
  assert.ok(html.includes("پرداخت هنگام تحویل"));
});
