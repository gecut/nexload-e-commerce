import assert from "node:assert/strict";
import test from "node:test";

import nextConfig from "../../../next.config";

/** The headers of a page; as in Next.js, a later entry replaces an earlier one of the same name. */
async function headersOf(path: string): Promise<Record<string, string>> {
  const entries = (await nextConfig.headers?.()) ?? [];
  const matching = entries.filter(({ source }) => new RegExp(`^${source.replace("/:path*", "(?:/.*)?")}$`, "u").test(path));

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
