import assert from "node:assert/strict";
import test from "node:test";

import { browserApiContract } from "./client";
import { apiContract } from "./index";

function isRecord (value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function collectRoutes (
  value: unknown,
  path: string[] = []
): string[] {
  if (!isRecord(value)) return [];

  const orpc = value["~orpc"];
  if (isRecord(orpc)) {
    const route = orpc.route;
    if (
      isRecord(route)
      && typeof route.method === "string"
      && typeof route.path === "string"
    ) {
      return [`${path.join(".")}:${route.method}:${route.path}`];
    }
  }

  return Object.entries(value).flatMap(([
    key,
    child
  ]) => collectRoutes(
    child, [
      ...path,
      key
    ]
  ));
}

test(
  "keeps browser and server API route contracts in parity", () => {
    assert.deepEqual(
      collectRoutes(browserApiContract).sort(), collectRoutes(apiContract).sort()
    );
  }
);

test(
  "exposes an authenticated cart quote route without client-owned authority", () => {
    const route = apiContract.cart.quote["~orpc"].route;
    const inputSchema = apiContract.cart.quote["~orpc"].inputSchema;

    assert.deepEqual(
      route, { method: "POST", path: "/cart/quote", }
    );
    assert.ok(inputSchema);
    assert.deepEqual(
      inputSchema.parse({
        customerId: 99,
        discountCode: "SUMMER",
        finalAmount: 1,
      }), { discountCode: "summer", }
    );
  }
);
