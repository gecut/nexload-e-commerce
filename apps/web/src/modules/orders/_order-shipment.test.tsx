import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { OrderShipment } from "./_order-shipment";

// Literal fixtures: the card reads only the order detail contract.
const method = {
  deliveryEstimate: "۲ تا ۴ روز کاری",
  paymentMode: "prepaid" as const,
  provider: "post" as const,
  title: "پست پیشتاز",
};

test("the card shows the method title and its delivery estimate", () => {
  const html = renderToStaticMarkup(
    <OrderShipment
      order={{ shippingMethod: method, trackingCode: null, trackingUrl: null }}
    />,
  );

  assert.ok(html.includes("پست پیشتاز"));
  assert.ok(html.includes("۲ تا ۴ روز کاری"));
  assert.ok(!html.includes("پیگیری مرسوله"));
});

test("a tracking code with a URL shows the code left-to-right and the tracking link", () => {
  const html = renderToStaticMarkup(
    <OrderShipment
      order={{
        shippingMethod: method,
        trackingCode: "123456789012345678901234",
        trackingUrl: "https://tracking.post.ir/?id=123456789012345678901234",
      }}
    />,
  );

  assert.match(html, /dir="ltr"[^>]*>(<span[^>]*>)?123456789012345678901234/);
  assert.match(
    html,
    /<a[^>]*href="https:\/\/tracking\.post\.ir\/\?id=123456789012345678901234"[^>]*>[^<]*پیگیری مرسوله/,
  );
});

test("a tracking code without a URL shows the code and no link", () => {
  const html = renderToStaticMarkup(
    <OrderShipment
      order={{
        shippingMethod: method,
        trackingCode: "TPX-55",
        trackingUrl: null,
      }}
    />,
  );

  assert.ok(html.includes("TPX-55"));
  assert.ok(!html.includes("پیگیری مرسوله"));
});
