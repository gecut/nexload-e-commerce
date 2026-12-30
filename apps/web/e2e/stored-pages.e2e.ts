import { expect, test } from "@playwright/test";

import { publicOrigin } from "../scripts/rig/config.mjs";
import { deployWeb, warmedUp } from "../scripts/rig/stack.mjs";
import { askWeb, sample } from "./_storefront";

const publicPages = [
  "/", "/shop", sample.category, sample.product, "/blogs", sample.article, "/about-us", "/cooperation", "/privacy", "/terms", "/returns",
];

test.beforeAll(async () => {
  // A real image is hours old when its container starts.
  await deployWeb("testing", { agedHours: 3 });
  await warmedUp();
});

test("the warm-up fills every public page before a visitor comes", async ({ request }) => {
  for (const address of publicPages) {
    const { cache, html, status } = await askWeb(request, address);

    expect.soft([address, status, cache]).toEqual([address, 200, "HIT"]);
    // The real menu, not the neutral one of the image.
    expect.soft(html, address).toContain("پوشاک");
  }
});

test("the frame of a page of one visitor is filled too", async ({ request }) => {
  for (const address of ["/cart", "/shop/results", "/blogs/results"]) expect.soft((await askWeb(request, address)).html, address).toContain("پوشاک");
});

test("no page names the address of the build as its own", async ({ request }) => {
  for (const address of [...publicPages, "/contact", "/robots.txt", "/sitemap.xml"]) {
    const { html } = await askWeb(request, address);

    expect.soft(html, address).not.toContain("localhost:3000");
  }
  expect((await askWeb(request, "/robots.txt")).html).toContain(`${publicOrigin}/sitemap.xml`);
});

test("a missing address is a real 404, on the first visit and later, and is never stored", async ({ request }) => {
  const missing = [
    "/shop/no-such-product", "/shop/c/no-such-category", "/shop/page/99", "/shop/page/1", `${sample.category}/page/99`,
    "/blogs/no-such-article", "/blogs/page/99", "/no-such-page", "/shop/%25", "/shop/c/%25",
    // A space behind a slug is another address, and would be another stored page.
    `${sample.product}%20`, `${sample.category}%20`, `${sample.article}%20`, "/blogs/%20", `/shop/${"x".repeat(300)}`,
  ];

  for (const address of missing) {
    for (const visit of [1, 2]) {
      const { cache, status } = await askWeb(request, address);

      expect.soft([address, visit, status, cache]).toEqual([address, visit, 404, "MISS"]);
    }
  }
});

test("no browser and no CDN keeps a stored page", async ({ request }) => {
  for (const address of [...publicPages, "/auth"]) {
    for (const headers of [undefined, { "next-router-prefetch": "1", rsc: "1" }]) {
      const answer = await request.get(address, headers && { headers });

      expect.soft(answer.headers()["cache-control"], address).toBe("private, no-cache");
    }
  }
});

test("an address with a filter from before leads to the results", async ({ request }) => {
  const target = async (address: string) => (await request.get(address, { maxRedirects: 0 })).headers().location;

  expect(await target("/shop?inStock=1&sort=price-asc")).toBe("/shop/results?inStock=1&sort=price-asc");
  expect(await target("/shop/c/clothing?onSale=1")).toBe("/shop/results?onSale=1&category=clothing");
  expect(await target("/blogs?category=guides")).toBe("/blogs/results?category=guides");
  expect(await target("/shop?page=2")).toMatch(/^\/shop\/page\/2/u);
  expect(await target("/shop/c/clothing?page=2")).toMatch(/^\/shop\/c\/clothing\/page\/2/u);
  expect(await target("/blogs?page=2")).toMatch(/^\/blogs\/page\/2/u);
});
