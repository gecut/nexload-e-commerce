import assert from "node:assert/strict";
import test from "node:test";

import { fallbackNavigation } from "@/shared/lib";

import { desktopNavigation, headerNavigation } from "./_header-navigation.util";

test("only the storefront paths the header supports are kept", () => {
  assert.deepEqual(
    headerNavigation([
      { label: "فروشگاه", newTab: false, url: "/shop" },
      { label: "بیرونی", newTab: true, url: "https://example.com" },
      { label: "همکاری", newTab: false, url: "/cooperation" },
    ]),
    [
      { label: "فروشگاه", newTab: false, url: "/shop" },
      { label: "همکاری", newTab: false, url: "/cooperation" },
    ],
  );
});

test("the fallback navigation is used when no item is kept", () => {
  assert.deepEqual(
    headerNavigation([
      { label: "بیرونی", newTab: true, url: "https://example.com" },
    ]),
    [...fallbackNavigation],
  );
});

test("desktopNavigation keeps only shop and blogs", () => {
  const items = [
    ...fallbackNavigation,
    { label: "همکاری", newTab: false, url: "/cooperation" },
  ];

  assert.equal(items.length, 7);
  assert.deepEqual(
    desktopNavigation(items).map((item) => item.url),
    ["/shop", "/blogs"],
  );
});
