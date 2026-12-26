import assert from "node:assert/strict";
import test from "node:test";

import { DrizzleQueryError } from "@payloadcms/db-postgres/drizzle";

import { onRequestError } from "../src/instrumentation";

const failed = async (routeType: "action" | "render" | "route", error = new Error("no database")) => {
  const lines: string[] = [];
  const write = process.stdout.write.bind(process.stdout);

  process.stdout.write = ((line: string | Uint8Array) => lines.push(String(line)) > 0) as typeof process.stdout.write;
  try {
    await onRequestError(
      error,
      { headers: { "x-trace-id": "trace-of-the-test" }, method: "GET", path: "/admin/collections/orders/12?q=0912" },
      {
        renderSource: "react-server-components",
        revalidateReason: undefined,
        routePath: "/(payload)/admin/[[...segments]]",
        routerKind: "App Router",
        routeType,
      },
    );
  } finally {
    process.stdout.write = write;
  }

  return lines.join("");
};

test("a page that fails on the server leaves one log line without the query", async () => {
  const line = await failed("render");

  assert.match(line, /cms\.page\.failed/u);
  assert.match(line, /no database/u);
  assert.doesNotMatch(line, /0912/u);
});

test("a layout and its page that fail for one reason leave one line", async () => {
  const error = new Error("no database");

  assert.notEqual(await failed("render", error), "");
  assert.equal(await failed("render", error), "");
});

test("a failed search leaves a line without the name that somebody typed", async () => {
  const line = await failed("action", new DrizzleQueryError("select 1 where name ilike $1", ["%مریم رضایی%"]));

  assert.match(line, /Failed query: select 1/u);
  assert.doesNotMatch(line, /مریم/u);
});

test("a route logs its own failure, so it gets no second line", async () => {
  assert.equal(await failed("route"), "");
});
