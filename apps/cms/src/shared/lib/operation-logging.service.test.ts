import assert from "node:assert/strict";
import test from "node:test";

import { captureLogs } from "@repo/observability/testing";

import { CMSOperationError } from "@nexload-sdk/payload-operations/errors";

import { instrumentCmsOperationHandlers } from "./operation-logging.service";

type Handlers = Parameters<typeof instrumentCmsOperationHandlers>[0];

/** One instrumented operation that throws `error`, called with the smallest context the wrapper reads. */
async function failWith(error: unknown): Promise<void> {
  const handlers = instrumentCmsOperationHandlers({
    orders: { getForCustomer: () => Promise.reject(error), },
  } as unknown as Handlers) as unknown as { orders: { getForCustomer: (context: unknown) => Promise<unknown> } };

  await assert.rejects(handlers.orders.getForCustomer({
    operation: { name: "getForCustomer", path: "orders.getForCustomer", },
    req: { headers: new Headers(), },
  }));
}

function operationRecords(lines: string[]) {
  return lines
    .map((line) => JSON.parse(line) as Record<string, unknown>)
    .filter((record) => record.event === "cms.operation");
}

test("a declared 4xx operation error is logged once at warn, not at error", async () => {
  const capture = captureLogs("cms", "trace");

  await failWith(new CMSOperationError({ code: "NOT_FOUND", defined: true, message: "Not found", status: 404, }));

  const [record, ...rest] = operationRecords(capture.lines);

  assert.equal(rest.length, 0);
  assert.ok(record);
  assert.equal(record.level, "warn");
  assert.equal(record.outcome, "failure");
  assert.equal(record.reason, "NOT_FOUND");
  assert.equal(record.status, 404);
});

test("an unexpected operation failure is still logged at error", async () => {
  const capture = captureLogs("cms", "trace");

  await failWith(new Error("database unavailable"));

  const [record, ...rest] = operationRecords(capture.lines);

  assert.equal(rest.length, 0);
  assert.ok(record);
  assert.equal(record.level, "error");
});

test("a declared 5xx operation error is still logged at error", async () => {
  const capture = captureLogs("cms", "trace");

  await failWith(new CMSOperationError({ code: "UNAVAILABLE", defined: true, message: "Unavailable", status: 503, }));

  const [record, ...rest] = operationRecords(capture.lines);

  assert.equal(rest.length, 0);
  assert.ok(record);
  assert.equal(record.level, "error");
});
