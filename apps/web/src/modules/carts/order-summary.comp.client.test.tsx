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
  const rootClass = /^<section [^>]*class="([^"]*)"/.exec(html)?.[1] ?? "";

  assert.ok(rootClass);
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
  const input =
    /<input[^>]*name="discountCode"[^>]*>|<input[^>]*placeholder="مثلاً: OFF20"[^>]*>/.exec(
      html,
    )?.[0] ?? "";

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

test("the savings show under their own reason, and the payable amount stays the subtotal", () => {
  const html = renderToStaticMarkup(
    <CartOrderSummary
      applyDiscount={async () => {}}
      appliedDiscount={null}
      checkoutHref="/checkout"
      discountCode=""
      discountPending={false}
      feedback={null}
      notes={["ارسال به سراسر کشور"]}
      savings={{ sale: 20000, tier: 45400 }}
      setDiscountCode={() => {}}
      subtotal={588600}
      totalQuantity={6}
    />,
  );

  assert.match(html, /تخفیف حراج<\/dt>[^۰-۹]*۲۰٬۰۰۰/);
  assert.match(html, /تخفیف تعداد<\/dt>[^۰-۹]*۴۵٬۴۰۰/);
  assert.match(html, /۶۵۴٬۰۰۰/);
  assert.match(html, /سود شما از این خرید: ۶۵٬۴۰۰ تومان/);
  assert.match(html, /aria-label="شرایط خرید"[\s\S]*ارسال به سراسر کشور/);
  assert.doesNotMatch(html, /<details[^>]* open/);
});

test("an applied code keeps the code field open", () => {
  const html = renderToStaticMarkup(
    <CartOrderSummary
      applyDiscount={async () => {}}
      appliedDiscount={{ code: "OFF10", discountedSubtotal: 900000 }}
      checkoutHref="/checkout"
      discountCode=""
      discountPending={false}
      feedback={null}
      setDiscountCode={() => {}}
      subtotal={1000000}
      totalQuantity={1}
    />,
  );

  assert.match(html, /<details[^>]* open/);
});

test("a cart on sale never calls its saving a quantity discount", () => {
  const html = renderToStaticMarkup(
    <CartOrderSummary
      applyDiscount={async () => {}}
      appliedDiscount={null}
      checkoutHref="/checkout"
      discountCode=""
      discountPending={false}
      feedback={null}
      savings={{ sale: 20000, tier: 0 }}
      setDiscountCode={() => {}}
      subtotal={80000}
      totalQuantity={1}
    />,
  );

  assert.match(html, /تخفیف حراج/);
  assert.doesNotMatch(html, /تخفیف تعداد/);
});
