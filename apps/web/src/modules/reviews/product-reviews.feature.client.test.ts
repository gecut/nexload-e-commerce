import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import type { ReviewItem, ReviewPage } from "./_api.types";

import { useProductReviews } from "./product-reviews.feature.client";

const review = (id: number) => ({ body: "خوب", id, rating: 4, reviewer: { displayName: "مریم" }, title: null, verifiedPurchase: true }) as unknown as ReviewItem;
const initial: ReviewPage = { items: [review(1), review(2)], page: 1, rating: { average: 4, count: 3 }, totalItems: 3, totalPages: 2 };
const member = "nexload_sid_set=1";

const run = (productId: number, answers: Record<string, unknown>, { cookie = "", first = initial as null | ReviewPage } = {}) =>
  runFeature(() => useProductReviews({ initial: first, productId }), { answers, cookie });

test("more reviews come after the ones already shown, and none comes twice", async () => {
  const page = await run(11, {
    "GET /products/11/reviews": { items: [review(2), review(3)], page: 2, rating: { average: 5, count: 4 }, totalItems: 4, totalPages: 2 },
  });

  assert.equal(page.now.hasMore, true);
  await page.act(({ loadMore }) => loadMore.run());

  assert.deepEqual(page.calls.map(({ method, path }) => [method, path]), [["GET", "/products/11/reviews?page=2&pageSize=10"]]);
  assert.deepEqual(page.now.reviews.map(({ id }) => id), [1, 2, 3]);
  assert.deepEqual(page.now.rating, { average: 5, count: 4 });
  assert.equal(page.now.totalItems, 4);
  assert.equal(page.now.hasMore, false);

  await page.act(({ loadMore }) => loadMore.run());
  assert.equal(page.calls.length, 1);
  await page.close();
});

test("a second press while more reviews are on their way asks only once", async () => {
  let answer: (value: unknown) => void = () => undefined;
  const page = await run(12, { "GET /products/12/reviews": () => new Promise((resolve) => { answer = resolve; }) });

  await page.act(({ loadMore }) => loadMore.run());
  assert.equal(page.now.loadMore.isPending, true);
  await page.act(({ loadMore }) => loadMore.run());
  assert.equal(page.calls.length, 1);

  await page.act(() => answer({ ...initial, items: [review(3)], page: 2 }));
  assert.equal(page.now.loadMore.isPending, false);
  await page.close();
});

test("when more reviews cannot be read, the ones on the page stay and the visitor can try again", async () => {
  const page = await run(13, { "GET /products/13/reviews": refusal(400, "BAD_REQUEST", "بعداً تلاش کنید.") });

  await page.act(({ loadMore }) => loadMore.run());
  assert.equal(page.now.loadMore.error, "بعداً تلاش کنید.");
  assert.equal(page.now.reviews.length, 2);
  assert.equal(page.now.hasMore, true);
  await page.close();
});

test("a page whose reviews could not be read says so", async () => {
  const page = await run(14, {}, { first: null });

  assert.equal(page.now.isLoadFailed, true);
  assert.deepEqual(page.now.reviews, []);
  await page.close();
});

test("a guest signs in first; then the form opens and nothing is sent", async () => {
  const page = await run(15, {});

  await page.act(({ form }) => form.open());
  assert.deepEqual(page.gates.map(({ reason }) => reason), ["review"]);
  assert.equal(page.now.form.isOpen, false);

  await page.act(() => page.gates[0]?.onSignedIn());
  assert.equal(page.now.form.isOpen, true);
  assert.equal(page.calls.length, 0);
  await page.close();
});

test("a lost answer about the visitor opens the form; only a guest signs in first", async () => {
  const page = await run(23, { "GET /auth/me": refusal(503, "SERVICE_UNAVAILABLE", "بعداً تلاش کنید.") }, { cookie: member });

  await page.act(({ form }) => form.open());

  assert.deepEqual(page.gates, []);
  assert.equal(page.now.form.isOpen, true);
  await page.close();
});

test("a member writes a review that is published at once: the form closes and the list is read again", async () => {
  const page = await run(16, {
    "GET /auth/me": { user: { id: 1 } },
    "GET /products/16/reviews": { items: [review(9), review(1)], page: 1, rating: { average: 5, count: 4 }, totalItems: 4, totalPages: 1 },
    "POST /products/16/reviews": review(9),
  }, { cookie: member });

  await page.act(({ form }) => form.open());
  assert.equal(page.now.form.isOpen, true);
  assert.equal(page.now.form.rating, 5);
  await page.act(({ form }) => {
    form.setBody("  خیلی خوب بود  ");
    form.setRating(4);
    form.setTitle("  ");
  });
  await page.act(({ form }) => form.submit());

  assert.deepEqual(page.calls.map(({ body, method, path }) => [method, path, body]), [
    ["GET", "/auth/me", ""],
    ["POST", "/products/16/reviews", { body: "خیلی خوب بود", rating: 4 }],
    ["GET", "/products/16/reviews?page=1&pageSize=10", ""],
  ]);
  assert.deepEqual(page.now.notice, { text: "دیدگاه شما منتشر شد.", tone: "success" });
  assert.equal(page.now.form.isOpen, false);
  assert.equal(page.now.form.body, "");
  assert.equal(page.now.form.rating, 5);
  assert.deepEqual(page.now.reviews.map(({ id }) => id), [9, 1]);
  assert.equal(page.now.totalItems, 4);

  // The next opening starts without the message of the last review.
  await page.act(({ form }) => form.open());
  assert.equal(page.now.notice, null);
  await page.close();
});

test("a review that was sent counts as sent, also when the list cannot be read again", async () => {
  const page = await run(17, {
    "GET /products/17/reviews": refusal(400, "BAD_REQUEST", "خطا"),
    "POST /products/17/reviews": review(9),
  });

  await page.act(({ form }) => {
    form.setBody("خیلی خوب بود");
    form.setTitle(" عالی ");
  });
  await page.act(({ form }) => form.submit());

  assert.deepEqual(page.calls[0]?.body, { body: "خیلی خوب بود", rating: 5, title: "عالی" });
  assert.deepEqual(page.now.notice, { text: "دیدگاه ارزشمند شما با موفقیت ثبت شد و پس از بازبینی منتشر می‌شود.", tone: "success" });
  assert.equal(page.now.form.notice, null);
  assert.equal(page.now.reviews.length, 2);
  await page.close();
});

test("a refused review says why inside the form and keeps what was written", async () => {
  const page = await run(18, {
    "GET /auth/me": { user: { id: 1 } },
    "POST /products/18/reviews": refusal(403, "FORBIDDEN", "فقط خریداران کالا می‌توانند نظر بدهند."),
  }, { cookie: member });

  await page.act(({ form }) => form.open());
  await page.act(({ form }) => form.setBody("خیلی خوب بود"));
  await page.act(({ form }) => form.submit());

  assert.deepEqual(page.now.form.notice, { text: "فقط خریداران کالا می‌توانند نظر بدهند.", tone: "danger" });
  assert.equal(page.now.notice, null);
  assert.equal(page.now.form.isOpen, true);
  assert.equal(page.now.form.body, "خیلی خوب بود");
  assert.equal(page.now.form.isPending, false);
  // The reason belongs to that attempt: a form that opens again starts without it.
  await page.act(({ form }) => form.close());
  await page.act(({ form }) => form.open());
  assert.equal(page.now.form.notice, null);
  await page.close();
});

test("a review that is too short is not sent, and its error goes with the next letter or with the form", async () => {
  const page = await run(19, {});

  await page.act(({ form }) => form.setBody(" خو "));
  await page.act(({ form }) => form.submit());
  assert.equal(page.now.form.bodyError, "لطفاً تجربه خرید خود را کامل‌تر بنویسید (حداقل ۳ نویسه).");
  assert.equal(page.calls.length, 0);
  await page.act(({ form }) => form.setBody(" خوب"));
  assert.equal(page.now.form.bodyError, undefined);

  await page.act(({ form }) => form.setBody("خ"));
  await page.act(({ form }) => form.submit());
  assert.ok(page.now.form.bodyError);
  await page.act(({ form }) => form.close());
  assert.equal(page.now.form.bodyError, undefined);
  assert.equal(page.now.form.body, "خ");
  await page.close();
});

test("a title that is too long is not sent, and its error goes with the next letter or with the form", async () => {
  const page = await run(20, {});

  await page.act(({ form }) => {
    form.setBody("خیلی خوب بود");
    form.setTitle("a".repeat(121));
  });
  await page.act(({ form }) => form.submit());
  assert.equal(page.now.form.titleError, "عنوان دیدگاه حداکثر ۱۲۰ نویسه است.");
  assert.equal(page.now.form.bodyError, undefined);
  assert.equal(page.calls.length, 0);
  await page.act(({ form }) => form.setTitle("عالی"));
  assert.equal(page.now.form.titleError, undefined);

  await page.act(({ form }) => form.setTitle("a".repeat(121)));
  await page.act(({ form }) => form.submit());
  assert.ok(page.now.form.titleError);
  await page.act(({ form }) => form.close());
  assert.equal(page.now.form.titleError, undefined);
  await page.close();
});

test("a second press while a review is on its way sends nothing", async () => {
  const page = await run(21, { "POST /products/21/reviews": () => new Promise(() => {}) });

  await page.act(({ form }) => form.setBody("خیلی خوب بود"));
  await page.act(({ form }) => form.submit());
  await page.act(({ form }) => form.submit());

  assert.equal(page.calls.length, 1);
  await page.close();
});

test("the visitor can read who may write a review and when it is shown", async () => {
  const page = await run(22, {});

  assert.equal(page.now.form.condition, "تنها خریداران کالا مجاز به ثبت نظر معتبر هستند.");
  assert.equal(page.now.form.explanation, "نظر و امتیاز شما پس از بررسی، برای راهنمایی سایر خریداران منتشر خواهد شد.");
  await page.close();
});
