import assert from "node:assert/strict";
import test from "node:test";

import { fallbackNavigation } from "@/shared/config/site";

import { headerNavigation } from "./_header-navigation";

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
    headerNavigation([{ label: "بیرونی", newTab: true, url: "https://example.com" }]),
    [...fallbackNavigation],
  );
});
