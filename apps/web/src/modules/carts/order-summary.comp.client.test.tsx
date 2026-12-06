import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { CartOrderSummary } from "./order-summary.comp.client";

test("the summary leaves stickiness to the cart column that holds it", () => {
  const html = renderToStaticMarkup(
    <CartOrderSummary
      applyDiscount={async () => {}}
      checkoutHref="/checkout"
      discountCode=""
      appliedDiscount={null}
      discountPending={false}
      feedback={null}
      setDiscountCode={() => {}}
      subtotal={100000}
      totalQuantity={1}
    />,
  );
  const rootClass = /^<div class="([^"]*)"/.exec(html)?.[1] ?? "";

  assert.doesNotMatch(rootClass, /\bsticky\b/);
});

test("the discount code field has a name besides its placeholder", () => {
  const html = renderToStaticMarkup(
    <CartOrderSummary
      applyDiscount={async () => {}}
      checkoutHref="/checkout"
      discountCode=""
      appliedDiscount={null}
      discountPending={false}
      feedback={null}
      setDiscountCode={() => {}}
      subtotal={100000}
      totalQuantity={1}
    />,
  );
  const input = /<input[^>]*name="discountCode"[^>]*>|<input[^>]*placeholder="مثلاً: OFF20"[^>]*>/.exec(html)?.[0] ?? "";

  assert.match(input, /aria-label="کد تخفیف"/);
});

test("the discount row names the applied code, not the text being typed", () => {
  const html = renderToStaticMarkup(
    <CartOrderSummary
      applyDiscount={async () => {}}
      appliedDiscount={{ code: "OFF10", discountedSubtotal: 900000 }}
      checkoutHref="/checkout"
      discountCode="OFF2"
      discountPending={false}
      feedback={null}
      setDiscountCode={() => {}}
      subtotal={1000000}
      totalQuantity={1}
    />,
  );

  assert.ok(html.includes(">OFF10<"));
  assert.ok(!html.includes(">OFF2<"));
});

test("a failed request after an applied code answers in the danger tone", () => {
  const html = renderToStaticMarkup(
    <CartOrderSummary
      applyDiscount={async () => {}}
      appliedDiscount={null}
      checkoutHref="/checkout"
      discountCode="NOPE"
      discountPending={false}
      feedback={{ text: "مورد درخواستی پیدا نشد.", tone: "danger" }}
      setDiscountCode={() => {}}
      subtotal={1000000}
      totalQuantity={1}
    />,
  );

  assert.match(html, /role="alert"[^>]*>[\s\S]*مورد درخواستی پیدا نشد\./);
  assert.ok(!html.includes("تخفیف اعمال‌شده"));
});
