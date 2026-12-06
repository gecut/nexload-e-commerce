import assert from "node:assert/strict";
import test from "node:test";

import { apiContract, } from "./api.contract";
import { browserApiContract, } from "./browser.contract";

type RouteNode = { "~orpc": { route: { method?: string; path?: string } } };

function isProcedure(value: unknown): value is RouteNode {
  return typeof value === "object" && value !== null && "~orpc" in value;
}

function collectRoutes(
  node: unknown, prefix: string, into: Map<string, string>
) {
  if (isProcedure(node)) {
    into.set(prefix, `${node["~orpc"].route.method} ${node["~orpc"].route.path}`);

    return;
  }
  if (typeof node !== "object" || node === null) return;
  for (const [key, child] of Object.entries(node)) {
    collectRoutes(
      child, prefix ? `${prefix}.${key}` : key, into
    );
  }
}

test("the browser contract lists every API route with the same method and path", () => {
  const server = new Map<string, string>();
  const browser = new Map<string, string>();

  collectRoutes(
    apiContract, "", server
  );
  collectRoutes(
    browserApiContract, "", browser
  );

  assert.deepEqual(Object.fromEntries(browser), Object.fromEntries(server));
});

test("customers.updateProfile is PATCH /customers/profile", () => {
  const browser = new Map<string, string>();

  collectRoutes(
    browserApiContract, "", browser
  );

  assert.equal(browser.get("customers.updateProfile"), "PATCH /customers/profile");
});
