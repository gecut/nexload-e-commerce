import assert from "node:assert/strict";
import test from "node:test";

import { notificationLink } from "./_notification-link.util";

test("the decision on a return opens the requests of its order", () => {
  for (const type of ["return-approved", "return-rejected"] as const) {
    assert.equal(
      notificationLink({ actionUrl: "/profile/orders/7", type })?.href,
      "/profile/orders/7#returns",
    );
  }
});

test("any other notification opens the address it carries", () => {
  assert.equal(
    notificationLink({ actionUrl: "/profile/orders/7", type: "order-shipped" })
      ?.href,
    "/profile/orders/7",
  );
});

test("a notification without an address inside the shop has no link", () => {
  assert.equal(
    notificationLink({ actionUrl: null, type: "return-approved" }),
    null,
  );
  assert.equal(
    notificationLink({
      actionUrl: "https://example.com/x",
      type: "return-approved",
    }),
    null,
  );
  assert.equal(
    notificationLink({ actionUrl: "//example.com/x", type: "order-shipped" }),
    null,
  );
});
