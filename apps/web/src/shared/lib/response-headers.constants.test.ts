import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

import nextConfig from "../../../next.config";

// The matcher that Next.js itself uses; it ships without types.
const { pathToRegexp } = createRequire(import.meta.url)("next/dist/compiled/path-to-regexp") as {
  pathToRegexp: (source: string) => RegExp;
};

/** The headers of a page; as in Next.js, a later entry replaces an earlier one of the same name. */
async function headersOf(path: string): Promise<Record<string, string>> {
  const entries = (await nextConfig.headers?.()) ?? [];
  const matching = entries.filter(({ source }) => pathToRegexp(source).test(path));

  return Object.fromEntries(matching.flatMap(({ headers }) => headers.map(({ key, value }) => [key, value])));
}

test("no page of the shop can be shown in the frame of another site", async () => {
  for (const path of ["/", "/shop", "/checkout", "/profile/orders/42", "/previews"]) {
    const headers = await headersOf(path);

    assert.equal(headers["X-Frame-Options"], "DENY", path);
    assert.match(headers["Content-Security-Policy"] ?? "", /frame-ancestors 'none'/u, path);
    assert.equal(headers["X-Content-Type-Options"], "nosniff", path);
    assert.equal(headers["Referrer-Policy"], "strict-origin-when-cross-origin", path);
  }
});

test("the panel can frame the preview, which keeps its other protections", async () => {
  const headers = await headersOf("/preview/home");

  assert.equal(headers["X-Frame-Options"], undefined);
  assert.doesNotMatch(headers["Content-Security-Policy"] ?? "", /frame-ancestors/u);
  assert.match(headers["Content-Security-Policy"] ?? "", /object-src 'none'/u);
  assert.equal(headers["X-Content-Type-Options"], "nosniff");
  assert.equal(headers["Referrer-Policy"], "no-referrer");
});

test("a stored page is asked for again each time, so no browser and no CDN keeps an old price", async () => {
  const stored = [
    "/", "/shop", "/shop/page/2", "/shop/c/hats", "/shop/c/hats/page/2", "/shop/felt-hat", `/shop/${encodeURIComponent("کلاه")}`,
    "/blogs", "/blogs/page/2", "/blogs/care", "/about-us", "/contact", "/privacy", "/auth", "/auth/reset-password",
  ];

  for (const path of stored) assert.equal((await headersOf(path))["Cache-Control"], "private, no-cache", path);
});

test("a page of one visitor keeps the stricter header that Next.js gives it", async () => {
  for (const path of ["/cart", "/checkout", "/profile", "/profile/orders/1", "/shop/results", "/blogs/results", "/api/health/livez", "/robots.txt"]) {
    assert.equal((await headersOf(path))["Cache-Control"], undefined, path);
  }
});
