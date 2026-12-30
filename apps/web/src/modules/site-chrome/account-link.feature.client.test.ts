import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";

import { useSiteChromeAccountLink } from "./account-link.feature.client";

const run = (cookie?: string) => runFeature(() => useSiteChromeAccountLink({ href: "/profile/orders", reason: "account" }), { cookie });

test("a member goes to the page at once, without a call", async () => {
  const page = await run("nexload_sid_set=1");

  await page.act(({ follow }) => follow());

  assert.deepEqual(page.router, ["push /profile/orders"]);
  assert.deepEqual(page.gates, []);
  assert.deepEqual(page.calls, []);
  await page.close();
});

test("a guest signs in first and then lands on the page", async () => {
  const page = await run();

  await page.act(({ follow }) => follow());
  assert.deepEqual(page.router, []);
  assert.deepEqual(page.gates.map(({ reason }) => reason), ["account"]);

  await page.act(() => page.gates[0]?.onSignedIn());
  assert.deepEqual(page.router, ["push /profile/orders"]);
  await page.close();
});
