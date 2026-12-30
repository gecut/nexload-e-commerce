import type { ReactNode } from "react";

import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";
import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { createElement } from "react";

import { startAnalytics, stopAnalytics } from "@/shared/lib/client";

import { useSiteChromeAnalyticsScript } from "./analytics-script.feature.client";

const settings = { scriptUrl: "https://stats.example/script.js", websiteId: "8c4b1c1e-5d0f-4d53-9f0e-0a4a3b1c2d3e" };

const runOn = (pathname: string) => runFeature(() => useSiteChromeAnalyticsScript(settings), {
  within: ({ children }: { children: ReactNode }) => createElement(PathnameContext.Provider, { value: pathname }, children),
});

test("the script counts for the website of the shop and keeps the search of a visitor out of the statistics", async () => {
  const page = await runOn("/shop/cap");

  assert.deepEqual(page.now, {
    "data-before-send": "cleanShopStatistics",
    "data-do-not-track": "true",
    "data-exclude-hash": "true",
    "data-exclude-search": "true",
    "data-website-id": "8c4b1c1e-5d0f-4d53-9f0e-0a4a3b1c2d3e",
    onError: stopAnalytics,
    onReady: startAnalytics,
    src: "https://stats.example/script.js",
    strategy: "afterInteractive",
  });
  await page.close();
});

test("the script finds the hook that cleans what it sends", async () => {
  const page = await runOn("/shop/cap");
  const clean = Reflect.get(window, "cleanShopStatistics") as (type: string, payload: unknown) => { url: string };

  assert.equal(clean("event", { url: "http://localhost:3000/shop/results?q=secret", website: "shop" }).url, "/shop/results");
  await page.close();
});

test("the preview of the panel is not counted", async () => {
  const page = await runOn("/preview/home");

  assert.equal(page.now, null);
  await page.close();
});
