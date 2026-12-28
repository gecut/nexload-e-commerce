import assert from "node:assert/strict";
import test from "node:test";

import { type AnalyticsEvent, analyticsPayload, cleanTrackerPayload } from "./_analytics-payload.util";

const origin = "https://shop.example";

const events: { data: Record<string, number>; event: AnalyticsEvent }[] = [
  { data: { productId: 7 }, event: { name: "view-product", productId: 7 } },
  {
    data: { amount: 450_000, productId: 7, quantity: 5 },
    event: { amount: 450_000, name: "add-to-cart", productId: 7, quantity: 5 },
  },
  { data: { amount: 900_000, itemCount: 3 }, event: { amount: 900_000, itemCount: 3, name: "begin-checkout" } },
  { data: { amount: 950_000, itemCount: 3 }, event: { amount: 950_000, itemCount: 3, name: "purchase" } },
];

for (const { data, event } of events) {
  test(`${event.name} sends its numbers and no text`, () => {
    const payload = analyticsPayload(event);

    assert.deepEqual(payload, { data, name: event.name });
    assert.ok(Object.values(payload.data).every((value) => Number.isFinite(value)));
  });
}

test("a value that is not a whole number sends nothing", () => {
  assert.equal(analyticsPayload({ name: "view-product", productId: "09123456789x" }), null);
  assert.equal(analyticsPayload({ amount: Number.NaN, itemCount: 1, name: "purchase" }), null);
});

/** What the tracker of Umami hands over for a page, with everything that could tell who the visitor is. */
const page = {
  hostname: "shop.example",
  id: "customer-42",
  language: "fa-IR",
  referrer: "https://shop.example/profile/orders/42?from=sms",
  screen: "390x844",
  tag: "ali",
  title: "سفارش NXC-00000042 | علی رضایی",
  url: "https://shop.example/profile/orders/42/receipt?phone=09123456789",
  website: "8c4b1c1e-5d0f-4d53-9f0e-0a4a3b1c2d3e",
};

test("a page view leaves with cleaned addresses, without its title and without any id of the visitor", () => {
  const sent = cleanTrackerPayload("event", page, origin);

  assert.deepEqual(sent, {
    hostname: "shop.example",
    language: "fa-IR",
    referrer: "/profile/orders/:id",
    screen: "390x844",
    url: "/profile/orders/:id/receipt",
    website: "8c4b1c1e-5d0f-4d53-9f0e-0a4a3b1c2d3e",
  });
  assert.doesNotMatch(JSON.stringify(sent), /42|0912|علی|\?/);
});

test("an event of the shop keeps its numbers and loses anything added to them", () => {
  const sent = cleanTrackerPayload(
    "event",
    { ...page, data: { amount: 950_000, itemCount: 3, phone: "09123456789" }, name: "purchase" },
    origin,
  );

  assert.equal(sent?.name, "purchase");
  assert.deepEqual(sent.data, { amount: 950_000, itemCount: 3 });
});

test("what the shop does not know is not sent", () => {
  assert.equal(cleanTrackerPayload("identify", page, origin), null);
  assert.equal(cleanTrackerPayload("error", page, origin), null);
  assert.equal(cleanTrackerPayload("event", { ...page, name: "ali-clicked" }, origin), null);
  assert.equal(cleanTrackerPayload("event", { ...page, data: { amount: "09123456789" }, name: "purchase" }, origin), null);
  assert.equal(cleanTrackerPayload("event", undefined, origin), null);
});

test("the preview of the panel is never counted", () => {
  assert.equal(cleanTrackerPayload("event", { ...page, url: "/preview/home?token=v1.abc" }, origin), null);
});
