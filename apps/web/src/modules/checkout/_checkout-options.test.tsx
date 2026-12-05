import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { checkedRadioValues, radioInputs } from "@/shared/testing/radio-inputs";

import { CheckoutAddressOptions } from "./_checkout-address-options";
import { CheckoutShippingOptions } from "./_checkout-shipping-options";
import { CheckoutTaxLine } from "./_checkout-tax-line";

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
  {
    deliveryEstimate: "۲ روز",
    description: "ارسال با پست پیشتاز",
    id: 31,
    paymentMode: "prepaid" as const,
    price: 0,
    title: "پست",
  },
  {
    deliveryEstimate: "امروز",
    description: null,
    id: 32,
    paymentMode: "pay-on-delivery" as const,
    price: 80_000,
    title: "پیک",
  },
];

const payOnDeliveryNote = "پرداخت هزینه ارسال هنگام تحویل";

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
  assert.deepEqual(checkedRadioValues(html), ["12"]);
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
  assert.deepEqual(checkedRadioValues(html), ["31"]);
});

test("shipping tiles show the description and the pay-on-delivery note", () => {
  const html = renderToStaticMarkup(
    <CheckoutShippingOptions
      methods={methods}
      onChange={() => {}}
      value="31"
    />,
  );

  assert.ok(html.includes("ارسال با پست پیشتاز"));
  assert.equal(html.split(payOnDeliveryNote).length - 1, 1);
});

test("the tax line is hidden when no tax applies", () => {
  const html = renderToStaticMarkup(
    <dl>
      <CheckoutTaxLine taxAmount={0} taxIncludedInPrices={false} />
    </dl>,
  );

  assert.equal(html, "<dl></dl>");
});

test("the tax line shows the amount and the included note", () => {
  const included = renderToStaticMarkup(
    <CheckoutTaxLine taxAmount={90_000} taxIncludedInPrices />,
  );
  const added = renderToStaticMarkup(
    <CheckoutTaxLine taxAmount={90_000} taxIncludedInPrices={false} />,
  );

  assert.ok(included.includes("مالیات بر ارزش افزوده"));
  assert.ok(included.includes("در قیمت‌ها لحاظ شده است"));
  assert.ok(added.includes("مالیات بر ارزش افزوده"));
  assert.ok(!added.includes("در قیمت‌ها لحاظ شده است"));
});
