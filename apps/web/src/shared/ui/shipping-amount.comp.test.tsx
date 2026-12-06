import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { ShippingAmount } from "./shipping-amount.comp";

test("pay-on-delivery shows the delivery payment note, not free and not an amount", () => {
  const html = renderToStaticMarkup(
    <ShippingAmount amount={80_000} paymentMode="pay-on-delivery" />,
  );

  assert.ok(html.includes("پرداخت هنگام تحویل"));
  assert.ok(!html.includes("رایگان"));
  assert.ok(!html.includes("۸۰٬۰۰۰"));
});

test("pay-on-delivery with a zero amount still shows the delivery payment note", () => {
  const html = renderToStaticMarkup(
    <ShippingAmount amount={0} paymentMode="pay-on-delivery" />,
  );

  assert.equal(html, "پرداخت هنگام تحویل");
});

test("prepaid shipping of zero is free", () => {
  const html = renderToStaticMarkup(
    <ShippingAmount amount={0} paymentMode="prepaid" />,
  );

  assert.equal(html, "رایگان");
});

test("prepaid shipping above zero shows the amount", () => {
  const html = renderToStaticMarkup(
    <ShippingAmount amount={80_000} paymentMode="prepaid" />,
  );

  assert.ok(html.includes("۸۰٬۰۰۰"));
});

test("a null payment mode is a legacy prepaid method and shows the amount", () => {
  const html = renderToStaticMarkup(
    <ShippingAmount amount={80_000} paymentMode={null} />,
  );

  assert.ok(html.includes("۸۰٬۰۰۰"));
  assert.ok(!html.includes("پرداخت هنگام تحویل"));
});
