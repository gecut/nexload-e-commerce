import assert from "node:assert/strict";
import test from "node:test";

import { captureLogs } from "@repo/observability/testing";

import type { CMSOperationSettledEvent } from "@nexload-sdk/payload-operations/server";

import { CMSOperationError } from "@nexload-sdk/payload-operations/errors";

import { withCmsTrace } from "./logging.service";
import { logSettledOperation } from "./operation-logging.service";

const refusal = (code: string, status: number) => ({
  code,
  error: new CMSOperationError({ code, data: { phone: "09120000000", }, defined: true, message: "Refused", status, }),
  status,
});

async function settled(outcome: Pick<CMSOperationSettledEvent, "code" | "error" | "status">): Promise<Record<string, unknown>> {
  const capture = captureLogs("cms", "trace");

  await withCmsTrace("trace-1", async () => logSettledOperation({
    durationMs: 12,
    operation: { name: "orders.getForCustomer", path: "orders/getForCustomer", },
    ...outcome,
  } as CMSOperationSettledEvent));

  const [record, ...rest] = capture.records().filter(({ event }) => event === "cms.operation");

  assert.equal(rest.length, 0);
  assert.ok(record);
  assert.equal(record.operation, "orders.getForCustomer");
  assert.equal(record.durationMs, 12);
  assert.equal(record.traceId, "trace-1");
  assert.equal(JSON.stringify(record).includes("09120000000"), false);

  return record;
}

test("a completed operation leaves one trace line", async () => {
  const record = await settled({ status: 200, });

  assert.equal(record.level, "trace");
  assert.equal(record.outcome, "success");
});

test("a declared 4xx operation error is logged once at warn, not at error", async () => {
  const record = await settled(refusal("NOT_FOUND", 404));

  assert.equal(record.level, "warn");
  assert.equal(record.outcome, "failure");
  assert.equal(record.reason, "NOT_FOUND");
  assert.equal(record.status, 404);
});

test("an unexpected operation failure is logged at error", async () => {
  const record = await settled({ code: "INTERNAL_SERVER_ERROR", error: new Error("database unavailable"), status: 500, });

  assert.equal(record.level, "error");
});

test("a declared 5xx operation error is logged at error", async () => {
  assert.equal((await settled(refusal("UNAVAILABLE", 503))).level, "error");
});
