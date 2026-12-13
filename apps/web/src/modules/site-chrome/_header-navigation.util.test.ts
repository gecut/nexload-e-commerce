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
      { label: "سفارش اختصاصی", newTab: false, url: "/custom-order" },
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

test("desktopNavigation keeps only shop, custom order and blogs", () => {
  const items = [
    ...fallbackNavigation,
    { label: "همکاری", newTab: false, url: "/cooperation" },
  ];

  assert.equal(items.length, 8);
  assert.deepEqual(
    desktopNavigation(items).map((item) => item.url),
    ["/shop", "/custom-order", "/blogs"],
  );
});

test("the custom order is added after the shop when the CMS list leaves it out", () => {
  assert.deepEqual(
    headerNavigation([
      { label: "خانه", newTab: false, url: "/" },
      { label: "فروشگاه", newTab: false, url: "/shop" },
      { label: "مجله", newTab: false, url: "/blogs" },
    ]).map((item) => item.url),
    ["/", "/shop", "/custom-order", "/blogs"],
  );
});

test("a custom order item from the CMS is kept once, with its own label", () => {
  const items = headerNavigation([
    { label: "سفارش ویژه", newTab: false, url: "/custom-order" },
    { label: "فروشگاه", newTab: false, url: "/shop" },
  ]);

  assert.equal(items.filter((item) => item.url === "/custom-order").length, 1);
  assert.equal(items[0]?.label, "سفارش ویژه");
});
