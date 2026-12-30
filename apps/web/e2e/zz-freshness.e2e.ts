import { type APIRequestContext, expect, test } from "@playwright/test";

import { deployWeb, warmedUp } from "../scripts/rig/stack.mjs";
import { askWeb, clearTags, sample, setCms, staffApi, webErrors } from "./_storefront";

type Named = { id: number; title: string };

const publicPages = ["/", "/shop", sample.category, sample.product, "/blogs", sample.article, "/privacy", "/cart", "/shop/results"];
const productSlug = sample.product.split("/").at(-1) ?? "";

/** The page as the next visitor gets it, once the storefront had a moment to renew it. */
const pageShows = (request: APIRequestContext, address: string, text: string) =>
  expect.poll(async () => (await askWeb(request, address)).html.includes(text), { timeout: 10_000 });

test.afterEach(() => setCms("up"));

test("a new product name reaches its page and the lists within seconds, and no other product is rendered again", async ({ request }) => {
  const staff = await staffApi(request);
  const product = await staff.find<Named>("products", "slug", productSlug);
  const changed = `${product.title} ویژه`;
  const other = await askWeb(request, "/shop/flower-vase");

  expect(other.cache).toBe("HIT");
  try {
    await staff.change("products", product.id, { title: changed });
    // One visit, after the storefront renewed the page itself: nobody gets the old version.
    await new Promise((resolve) => {
      setTimeout(resolve, 4_000);
    });
    expect((await askWeb(request, sample.product)).html).toContain(changed);
    await pageShows(request, "/shop", changed).toBe(true);
    expect((await askWeb(request, "/shop/flower-vase")).cache).toBe("HIT");
    expect((await askWeb(request, "/privacy")).cache).toBe("HIT");
  } finally {
    await staff.change("products", product.id, { title: product.title });
  }
  await pageShows(request, sample.product, changed).toBe(false);
});

test("a new price stands on the page of its product and on its lists for the very next visitor", async ({ request }) => {
  const staff = await staffApi(request);
  const product = await staff.find<Named>("products", "slug", productSlug);
  const variant = await staff.find<{ id: number; price: number }>("product-variants", "product", String(product.id));
  const price = 7_654_321;

  try {
    await staff.change("product-variants", variant.id, { price });
    await new Promise((resolve) => {
      setTimeout(resolve, 4_000);
    });
    // The message names the product only by its id.
    const answer = await askWeb(request, sample.product);

    expect(answer.html).toContain(String(price));
    expect(answer.cache).toBe("HIT");
    // Every stored list that shows its card is renewed too.
    for (const address of ["/shop", "/shop/c/bags"]) expect((await askWeb(request, address)).html, address).toContain(String(price));
  } finally {
    await staff.change("product-variants", variant.id, { price: variant.price });
  }
  await pageShows(request, sample.product, String(price)).toBe(false);
});

test("a change that arrives while a page is rendered is not lost", async ({ request }) => {
  const address = "/shop/flower-vase";
  const staff = await staffApi(request);
  const { id } = await staff.find<Named>("products", "slug", "flower-vase");
  // No page is renewed for this tag, so every visit here is one of the test.
  const tag = `reviews:${id}`;

  for (const delay of [0, 10, 20, 40, 80, 160]) {
    await expect.poll(async () => (await askWeb(request, address)).cache).toBe("HIT");
    await clearTags([tag]);
    // Gets the old version and starts the render.
    expect((await askWeb(request, address)).cache).toBe("STALE");
    await new Promise((resolve) => {
      setTimeout(resolve, delay);
    });
    await clearTags([tag]);
    await new Promise((resolve) => {
      setTimeout(resolve, 1_200);
    });
    expect.soft([delay, (await askWeb(request, address)).cache]).toEqual([delay, "STALE"]);
  }
});

test("a search and a preview write no error into the log", async ({ request }) => {
  const before = webErrors().length;

  for (const address of ["/shop/results?q=mug", "/shop/results?min=100", "/blogs/results?q=x", "/preview/home?token=x", "/cart"]) {
    expect.soft([address, (await askWeb(request, address)).status]).toEqual([address, 200]);
  }
  await new Promise((resolve) => {
    setTimeout(resolve, 1_500);
  });
  expect(webErrors().slice(before)).toEqual([]);
});

test("without the CMS the stored pages stay, an unknown one is an error and not a missing page, and all recovers", async ({ request }) => {
  const fresh = "/shop/c/clothing/page/2";

  await setCms("down");
  for (const address of publicPages) expect.soft([address, (await askWeb(request, address)).status]).toEqual([address, 200]);
  const failed = await askWeb(request, "/shop/not-seen-before");

  expect(failed.status).toBe(500);
  expect(failed.html).not.toContain("noindex");
  await setCms("up");
  await expect.poll(async () => (await askWeb(request, "/shop/not-seen-before")).status, { timeout: 40_000 }).toBe(404);
  expect([200, 404]).toContain((await askWeb(request, fresh)).status);
});

test("an old image that starts while the CMS is down answers every page, and fills them when the CMS is back", async ({ request }) => {
  await setCms("down");
  await deployWeb("testing", { agedHours: 72 });
  for (const address of ["/", "/about-us", "/contact", "/cart", "/auth", "/cooperation"]) {
    for (const visit of [1, 2]) expect.soft([address, visit, (await askWeb(request, address)).status]).toEqual([address, visit, 200]);
  }
  await setCms("up");
  await warmedUp();
  for (const address of publicPages) expect.soft((await askWeb(request, address)).html, address).toContain("پوشاک");
});
