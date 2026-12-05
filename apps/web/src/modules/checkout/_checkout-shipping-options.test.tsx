import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { CheckoutShippingOptions } from "./_checkout-shipping-options";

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

test("a pay-on-delivery method is labelled freight, not free", () => {
  const html = render("pay-on-delivery", 0);

  assert.ok(html.includes("پس‌کرایه"));
  assert.ok(!html.includes("رایگان"));
});

test("a prepaid method of zero is free", () => {
  const html = render("prepaid", 0);

  assert.ok(html.includes("رایگان"));
  assert.ok(!html.includes("پس‌کرایه"));
});
