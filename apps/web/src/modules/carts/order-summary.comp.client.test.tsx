import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { CartOrderSummary, type CartOrderSummaryProps } from "./order-summary.comp.client";

const checkout: CartOrderSummaryProps["checkout"] = { follow: () => true, href: "/checkout", needsSignIn: false };
const noDiscount: CartOrderSummaryProps["discount"] = {
  applied: null,
  apply: async () => {},
  canApply: false,
  code: "",
  feedback: null,
  isPending: false,
  setCode: () => {},
};

test("the summary leaves stickiness to the cart column that holds it", () => {
  const html = renderToStaticMarkup(
    <CartOrderSummary
      checkout={checkout}
      discount={noDiscount}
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
      checkout={checkout}
      discount={noDiscount}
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
      checkout={checkout}
      discount={{ ...noDiscount, applied: { code: "OFF10", discountedSubtotal: 900000 }, canApply: true, code: "OFF2" }}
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
      checkout={checkout}
      discount={{ ...noDiscount, canApply: true, code: "NOPE", feedback: { text: "مورد درخواستی پیدا نشد.", tone: "danger" } }}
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
      checkout={checkout}
      discount={noDiscount}
      notes={["ارسال به سراسر کشور"]}
      savings={{ sale: 20000, tier: 45400 }}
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
      checkout={checkout}
      discount={{ ...noDiscount, applied: { code: "OFF10", discountedSubtotal: 900000 } }}
      subtotal={1000000}
      totalQuantity={1}
    />,
  );

  assert.match(html, /<details[^>]* open/);
});

test("a cart on sale never calls its saving a quantity discount", () => {
  const html = renderToStaticMarkup(
    <CartOrderSummary
      checkout={checkout}
      discount={noDiscount}
      savings={{ sale: 20000, tier: 0 }}
      subtotal={80000}
      totalQuantity={1}
    />,
  );

  assert.match(html, /تخفیف حراج/);
  assert.doesNotMatch(html, /تخفیف تعداد/);
});
