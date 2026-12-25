import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";

import { moderateReview, readReview } from "./_operations.adapter";

const { fetch: realFetch } = globalThis;
let answer: Response | null = null;
let sent: { body: unknown; path: string }[] = [];

/** A network that writes down each request, and is offline when there is no answer. */
beforeEach(() => {
  answer = null;
  sent = [];
  Object.assign(globalThis, {
    fetch: async (url: string | URL, init?: RequestInit) => {
      const { pathname, search } = new URL(url, "https://panel.test");

      sent.push({ body: init?.body ? JSON.parse(String(init.body)) : null, path: `${pathname}${search}` });
      if (!answer) throw new Error("offline");

      return answer;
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

void test("a drawer reads the stored review, with ids for its relationships", async () => {
  answer = Response.json({ id: 7, status: "approved" });
  assert.deepEqual(await readReview(7), { id: 7, status: "approved" });
  assert.deepEqual(sent, [{ body: null, path: "/api/reviews/7?depth=0" }]);
});

void test("a review that cannot be read is never taken for the stored one", async () => {
  answer = Response.json({ errors: [{ message: "no" }] }, { status: 403 });
  await assert.rejects(readReview(7), /403/);
});
