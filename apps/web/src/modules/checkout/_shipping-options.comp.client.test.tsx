import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { CheckoutShippingOptions } from "./_shipping-options.comp.client";

// Literal fixture: a method as the checkout preview offers it.
const method = {
  deliveryEstimate: "۳ تا ۵ روز کاری",
  description: null,
  id: 41,
  paymentMode: "prepaid" as const,
  price: 0,
  title: "پیک",
};

function render(paymentMode: "pay-on-delivery" | "prepaid", price: number) {
  return renderToStaticMarkup(
    <CheckoutShippingOptions
      methods={[{ ...method, paymentMode, price }]}
      onChange={() => {}}
      value="41"
    />,
  );
}

// The tile shares the wording of the checkout summary and the order breakdown.
test("a pay-on-delivery method is paid on delivery, not free", () => {
  const html = render("pay-on-delivery", 0);

  assert.ok(html.includes("پرداخت هنگام تحویل"));
  assert.ok(!html.includes("رایگان"));
  assert.ok(!html.includes("پس‌کرایه"));
});

test("a prepaid method of zero is free", () => {
  const html = render("prepaid", 0);

  assert.ok(html.includes("رایگان"));
  assert.ok(!html.includes("پرداخت هنگام تحویل"));
});
