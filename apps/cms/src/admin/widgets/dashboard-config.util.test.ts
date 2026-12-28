import type { PayloadRequest } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { fixtureStaffUser } from "../../../test/commerce-fixtures";
import configPromise from "../../payload.config";
import { shopDashboard } from "./dashboard.config";

async function layoutFor(role: "admin" | "employee") {
  const { defaultLayout } = shopDashboard;

  assert.ok(typeof defaultLayout === "function");

  const layout = await defaultLayout({ req: { user: fixtureStaffUser(role) } as unknown as PayloadRequest });

  return layout.map(({ widgetSlug, width }) => [widgetSlug, width]);
}

const everybody = [
  ["waiting-work", "large"],
  ["ongoing-work", "small"],
  ["oldest-orders", "medium"],
  ["low-stock", "medium"],
  ["awaited-variants", "full"],
];

void test("everybody on the staff sees the work first, then the oldest orders beside the low stock, then who waits", async () => {
  assert.deepEqual(await layoutFor("employee"), everybody);
});

void test("an admin sees the same cards, and below them the money and the faults", async () => {
  assert.deepEqual(await layoutFor("admin"), [
    ...everybody,
    ["income", "full"],
    ["best-sellers", "medium"],
    ["system-health", "medium"],
  ]);
});

void test("the layout names only registered widgets", async () => {
  const registered = shopDashboard.widgets.map(({ slug }) => slug);

  for (const [slug] of await layoutFor("admin")) assert.ok(registered.includes(slug as string));
});

void test("the built config has the title with the search, the eight cards and their layout", async () => {
  const { admin } = await configPromise;
  const built = admin.dashboard.widgets.map(({ slug }) => slug);

  assert.deepEqual(admin.components.beforeDashboard, ["@/admin/start-page/header.comp#StartPageHeader"]);
  assert.equal(admin.dashboard.defaultLayout, shopDashboard.defaultLayout);
  // The last one is Payload's own. It must not reach the array of the shop, so the config gets a copy.
  assert.deepEqual(built, [
    "waiting-work", "ongoing-work", "oldest-orders", "low-stock", "awaited-variants", "income", "best-sellers",
    "system-health", "collections",
  ]);
  assert.equal(shopDashboard.widgets.length, 8);
});
