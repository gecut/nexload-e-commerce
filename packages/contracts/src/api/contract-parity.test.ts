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
