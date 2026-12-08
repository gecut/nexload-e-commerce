import assert from "node:assert/strict";
import test from "node:test";

import { captureLogs } from "@repo/observability/testing";

import type { PaymentResult } from "./_gateway-completion.service";

import { reconcileOnce, startVerificationReconciler } from "./verification.job";

test("the reconciler completes every stale attempt and counts failures", async () => {
  const capture = captureLogs("api");
  const completed: string[] = [];

  const summary = await reconcileOnce({
    complete: async (reference): Promise<PaymentResult> => {
      completed.push(reference);
      if (reference === "3") throw new Error("CMS unavailable");

      return { outcome: reference === "1" ? "succeeded" : "pending", reason: null, target: { orderId: Number(reference), purpose: "full", targetType: "order", }, };
    },
    listStale: async () => [
      { provider: "zibal", providerReference: "1", },
      { provider: "zibal", providerReference: "2", },
      { provider: "zibal", providerReference: "3", }
    ],
  });

  assert.deepEqual(summary, { completed: 1, failed: 2, scanned: 3, });
  assert.deepEqual(completed, ["1", "2", "3"]);
  // Only the attempt that threw is logged here; a pending one was logged by the completer.
  const records = capture.records();
  const record = records.at(0);

  assert.equal(records.length, 1);
  assert.ok(record);
  assert.equal(record.event, "payment.reconciler.attempt_failed");
  assert.equal(record.providerReference, "3");
  assert.equal(typeof record.durationMs, "number");
});

test("the attempt log carries the measured duration", async () => {
  const capture = captureLogs("api");

  await reconcileOnce({
    complete: async () => {
      await new Promise((resolve) => setTimeout(resolve, 25));
      throw new Error("CMS unavailable");
    },
    listStale: async () => [{ provider: "zibal", providerReference: "9", }],
  });

  const duration = capture.records()[0]?.durationMs;

  assert.equal(typeof duration === "number" && duration >= 20, true);
});

test("stop waits for the tick in flight", async () => {
  captureLogs("api");
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const state = { finished: false, started: false, };
  const reconciler = startVerificationReconciler({
    deps: {
      complete: async () => ({ outcome: "succeeded", reason: null, target: { orderId: 1, purpose: "full", targetType: "order", }, }),
      listStale: async () => {
        state.started = true;
        await gate;
        state.finished = true;

        return [];
      },
    },
    intervalMs: 5,
  });

  while (!state.started) await new Promise((resolve) => setTimeout(resolve, 2));
  let stopped = false;
  const stopping = reconciler.stop().then(() => { stopped = true; });

  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(stopped, false);
  release();
  await stopping;
  assert.equal(state.finished, true);
  assert.equal(stopped, true);
});

test("stop with no tick running resolves at once and ends the schedule", async () => {
  let calls = 0;
  const reconciler = startVerificationReconciler({
    deps: {
      complete: async () => ({ outcome: "succeeded", reason: null, target: { orderId: 1, purpose: "full", targetType: "order", }, }),
      listStale: async () => {
        calls += 1;

        return [];
      },
    },
    intervalMs: 1_000,
  });

  await reconciler.stop();
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(calls, 0);
});
