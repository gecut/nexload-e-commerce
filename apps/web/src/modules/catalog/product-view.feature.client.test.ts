import assert from "node:assert/strict";
import test, { after, before } from "node:test";

import { runFeature } from "@test/run-feature";

import { useProductView } from "./product-view.feature.client";

type ModuleMocker = { module: (specifier: string, factory: () => Record<string, unknown>) => void };

// "bun:test" is loaded through a variable so the web tsconfig needs no Bun types.
const bunTestSpecifier = "bun:test";
const { mock } = (await import(bunTestSpecifier)) as { mock: ModuleMocker };

const events: unknown[] = [];
const statistics = { ...(await import("@/shared/lib/analytics.service.client")) };

before(() => {
  mock.module("@/shared/lib/analytics.service.client", () => ({ ...statistics, track: (event: unknown) => void events.push(event) }));
});
// The other test files of the process get the real one back.
after(() => {
  mock.module("@/shared/lib/analytics.service.client", () => statistics);
});

test("one visit of a product counts one view", async () => {
  const page = await runFeature(() => useProductView(7));

  await page.act(() => undefined);

  assert.deepEqual(events, [{ name: "view-product", productId: 7 }]);
  await page.close();
});
