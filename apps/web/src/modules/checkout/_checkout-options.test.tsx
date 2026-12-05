import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { CheckoutAddressOptions } from "./_checkout-address-options";
import { CheckoutShippingOptions } from "./_checkout-shipping-options";

// Literal fixtures: track B has no API or seeded database.
const addresses = [
  {
    city: "تهران",
    fullAddress: "خیابان یک",
    id: 11,
    label: "خانه",
    province: "تهران",
    receiverName: "علی",
  },
  {
    city: "شیراز",
    fullAddress: "خیابان دو",
    id: 12,
    label: "",
    province: "فارس",
    receiverName: "سارا",
  },
];

const methods = [
  { deliveryEstimate: "۲ روز", id: 31, price: 0, title: "پست" },
  { deliveryEstimate: "امروز", id: 32, price: 80_000, title: "پیک" },
];

function radioInputs(html: string) {
  return html.match(/<input[^>]*type="radio"[^>]*>/g) ?? [];
}

function checkedValues(html: string) {
  return radioInputs(html)
    .filter((input) => /\schecked(=""|\s|>|\/)/.test(input))
    .map((input) => /value="([^"]*)"/.exec(input)?.[1]);
}

test("each address tile renders one native radio input", () => {
  const html = renderToStaticMarkup(
    <CheckoutAddressOptions
      addresses={addresses}
      onChange={() => {}}
      value="12"
    />,
  );
  const inputs = radioInputs(html);

  assert.equal(inputs.length, addresses.length);
  for (const address of addresses) {
    assert.ok(
      inputs.some((input) => input.includes(`value="${address.id}"`)),
      `address ${address.id}`,
    );
  }
  assert.deepEqual(checkedValues(html), ["12"]);
});

test("each shipping tile renders one native radio input", () => {
  const html = renderToStaticMarkup(
    <CheckoutShippingOptions
      methods={methods}
      onChange={() => {}}
      value="31"
    />,
  );
  const inputs = radioInputs(html);

  assert.equal(inputs.length, methods.length);
  for (const method of methods) {
    assert.ok(
      inputs.some((input) => input.includes(`value="${method.id}"`)),
      `method ${method.id}`,
    );
  }
  assert.deepEqual(checkedValues(html), ["31"]);
});
