import assert from "node:assert/strict";
import { test } from "node:test";

import { apiHealthCheck, registerApiRuntimeChecks } from "./manager.service";

const completed = { lastPass: { outcome: "success", }, runningSince: null, state: "started", };
const states = { payment: completed as Record<string, unknown>, sms: completed as Record<string, unknown>, };

registerApiRuntimeChecks({
  paymentWorker: { status: () => states.payment as typeof completed, },
  server: { pendingRequests: 0, pendingWebSockets: 0, },
  smsWorker: { status: () => states.sms as typeof completed, },
});

async function paymentWorkerStatus (status: Record<string, unknown>): Promise<string | undefined> {
  states.payment = { ...completed, ...status, };
  const report = await apiHealthCheck.run("diagnostics");

  return report.checks.find(({ name, }) => name === "payment.worker")?.status;
}

test("a started worker whose last pass succeeded is ok", async () => {
  assert.equal(await paymentWorkerStatus({}), "ok");
});

for (const [name, status] of [
  ["whose last pass failed", { lastPass: { outcome: "failure", }, }],
  ["that is stopped", { state: "stopped", }],
  ["whose pass hangs", { runningSince: new Date(Date.now() - 121_000).toISOString(), }]
] as const) {
  test(`a worker ${name} degrades the diagnostics`, async () => {
    assert.equal(await paymentWorkerStatus(status), "degraded");
  });
}

test("a failed worker is not part of the readiness: a restart does not bring the CMS back", async () => {
  states.payment = { ...completed, state: "stopped", };
  const report = await apiHealthCheck.run("readiness");

  assert.equal(report.checks.some(({ name, }) => name.endsWith(".worker")), false);
});
