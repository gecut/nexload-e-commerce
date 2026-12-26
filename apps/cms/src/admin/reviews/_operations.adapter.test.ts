import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";

import { moderateReview } from "./_operations.adapter";

const { fetch: realFetch } = globalThis;
let sent: { body: unknown; path: string }[] = [];

/** A network that writes down each request, and is offline. */
beforeEach(() => {
  sent = [];
  Object.assign(globalThis, {
    fetch: async (url: string | URL, init?: RequestInit) => {
      const { pathname, search } = new URL(url, "https://panel.test");

      sent.push({ body: init?.body ? JSON.parse(String(init.body)) : null, path: `${pathname}${search}` });
      throw new Error("offline");
    },
    window: { location: { origin: "https://panel.test" } },
  });
});

afterEach(() => {
  Object.assign(globalThis, { fetch: realFetch });
  Reflect.deleteProperty(globalThis, "window");
});

void test("a decision sends the review and the new status", async () => {
  await assert.rejects(moderateReview({ reviewId: 7, status: "rejected" }));
  assert.deepEqual(sent, [{ body: { reviewId: 7, status: "rejected" }, path: "/api/commerce/reviews/moderate" }]);
});
