import assert from "node:assert/strict";
import test from "node:test";

import { type FeatureShop, keptPage, refusal, runFeature } from "@test/run-feature";

import { useWishedProducts } from "@/shared/lib/client";

import type { WishlistProduct } from "./profile.types";

import { useAccountWishlist } from "./wishlist.feature.client";

const member = { displayName: "مریم رضایی", hasPassword: true, id: 1, phone: "+989120000000", requiresProfileCompletion: false };
const product = (id: number) => ({ id, title: `محصول ${id}` }) as unknown as WishlistProduct;

/** The page of a member whose list the shop keeps. */
async function run(initial: WishlistProduct[], onList: Set<number>, answers: Record<string, unknown> = {}, within?: FeatureShop["within"]) {
  // The hearts of a tab outlive a page: a visit without a member leaves no list of the test before.
  await (await runFeature(useWishedProducts)).close();

  return runFeature(() => useAccountWishlist(initial), {
    answers: { "GET /auth/me": member, "GET /wishlist": () => [...onList].map(product), ...answers },
    cookie: "nexload_sid_set=1",
    within,
  });
}
const ids = (products: WishlistProduct[]) => products.map(({ id }) => id);

test("the page shows the cards that are still on the list, and asks the server for nothing", async () => {
  const page = await run([product(401), product(402)], new Set([402]));

  assert.deepEqual(ids(page.now.products), [402]);
  assert.deepEqual(page.router, []);
  await page.close();
});

test("a product on the list without a card is asked for once", async () => {
  const page = await run([product(411)], new Set([411, 412]), { "DELETE /wishlist/411": refusal(503, "SERVICE_UNAVAILABLE", "بعداً تلاش کنید.") });

  assert.deepEqual(ids(page.now.products), [411]);
  assert.deepEqual(page.router, ["refresh"]);
  // The page draws again, but the list is the same.
  await page.act(({ remove }) => remove(411));

  assert.deepEqual(page.router, ["refresh"]);
  await page.close();
});

test("a removed product leaves the page without reading it again", async () => {
  const onList = new Set([421, 422]);
  const page = await run([product(421), product(422)], onList, {
    "DELETE /wishlist/421": () => {
      onList.delete(421);

      return { productIds: [...onList] };
    },
  });
  let isDone: boolean | undefined;

  await page.act(async ({ remove }) => {
    isDone = await remove(421);
  });

  assert.equal(isDone, true);
  assert.deepEqual(page.calls.filter(({ method }) => method !== "GET").map(({ method, path }) => [method, path]), [["DELETE", "/wishlist/421"]]);
  assert.deepEqual(ids(page.now.products), [422]);
  assert.deepEqual(page.router, []);
  assert.equal(page.now.notice, null);
  assert.equal(page.now.isPending, false);
  await page.close();
});

test("a refused removal keeps the question open and the product on the page", async () => {
  const page = await run([product(431)], new Set([431]), { "DELETE /wishlist/431": refusal(503, "SERVICE_UNAVAILABLE", "بعداً تلاش کنید.") });
  let isDone: boolean | undefined;

  await page.act(async ({ remove }) => {
    isDone = await remove(431);
  });

  assert.equal(isDone, false);
  assert.deepEqual(page.now.notice, { text: "بعداً تلاش کنید.", tone: "danger" });
  assert.deepEqual(ids(page.now.products), [431]);
  assert.equal(page.now.isPending, false);
  await page.close();
});

test("a visitor whose session ended is sent to the server, which asks for the sign-in", async () => {
  const page = await run([product(441)], new Set([441]), { "DELETE /wishlist/441": refusal(401, "UNAUTHORIZED", "ابتدا وارد شوید.") });
  let isDone: boolean | undefined;

  await page.act(async ({ remove }) => {
    isDone = await remove(441);
  });

  assert.equal(isDone, true);
  assert.deepEqual(page.router, ["refresh"]);
  assert.equal(page.now.notice, null);
  await page.close();
});

test("a list that is read again and names the same missing product asks the server no second time", async () => {
  const onList = new Set([451, 452]);
  const { hide, Kept, show } = keptPage();
  const page = await run([product(451)], onList, {}, Kept);
  // Every visit reads the list again.
  const visitAgain = async () => {
    await page.act(hide);
    await page.act(show);
  };

  assert.deepEqual(page.router, ["refresh"]);
  await visitAgain();
  assert.deepEqual(page.router, ["refresh"]);
  onList.add(453);
  await visitAgain();

  assert.deepEqual(page.router, ["refresh", "refresh"]);
  await page.close();
});

test("the message of a refused removal goes when the visitor asks about another product", async () => {
  const page = await run([product(461)], new Set([461]), { "DELETE /wishlist/461": refusal(503, "SERVICE_UNAVAILABLE", "بعداً تلاش کنید.") });

  await page.act(({ remove }) => remove(461));
  await page.act(({ clearNotice }) => clearNotice());

  assert.equal(page.now.notice, null);
  await page.close();
});
