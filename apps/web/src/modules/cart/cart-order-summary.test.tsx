import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { CartOrderSummary } from "./cart-order-summary";

test("the summary leaves stickiness to the cart column that holds it", () => {
  const html = renderToStaticMarkup(
    <CartOrderSummary
      applyDiscount={async () => {}}
      checkoutHref="/checkout"
      discountCode=""
      discountPending={false}
      finalSubtotal={100000}
      message={null}
      quote={null}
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
      discountPending={false}
      finalSubtotal={100000}
      message={null}
      quote={null}
      setDiscountCode={() => {}}
      subtotal={100000}
      totalQuantity={1}
    />,
  );
  const input = /<input[^>]*name="discountCode"[^>]*>|<input[^>]*placeholder="مثلاً: OFF20"[^>]*>/.exec(html)?.[0] ?? "";

  assert.match(input, /aria-label="کد تخفیف"/);
});
