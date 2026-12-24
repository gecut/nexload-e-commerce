import type { PayloadRequest } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { fixtureStaffUser } from "../../../test/commerce-fixtures";
import { shopDashboard } from "./dashboard.config";

async function layoutFor(role: "admin" | "employee") {
  const { defaultLayout } = shopDashboard;

  assert.ok(typeof defaultLayout === "function");

  const layout = await defaultLayout({ req: { user: fixtureStaffUser(role) } as unknown as PayloadRequest });

  return layout.map(({ widgetSlug, width }) => [widgetSlug, width]);
}

void test("everybody on the staff sees the work first, then the oldest orders beside the low stock", async () => {
  const expected = [
    ["waiting-work", "large"],
    ["ongoing-work", "small"],
    ["oldest-orders", "medium"],
    ["low-stock", "medium"],
  ];

  assert.deepEqual(await layoutFor("employee"), expected);
  assert.deepEqual(await layoutFor("admin"), expected);
});

void test("the layout names only registered widgets", async () => {
  const registered = shopDashboard.widgets.map(({ slug }) => slug);

  assert.ok(!registered.includes("collections"));

  for (const [slug] of await layoutFor("admin")) assert.ok(registered.includes(slug as string));
});
