import assert from "node:assert/strict";
import test from "node:test";

import type { PaymentResult } from "./complete-gateway-payment";

import { reconcileOnce } from "./verification-reconciler";

test("the reconciler completes every stale attempt and counts failures", async () => {
  const completed: string[] = [];

  const summary = await reconcileOnce({
    complete: async (reference): Promise<PaymentResult> => {
      completed.push(reference);
      if (reference === "3") throw new Error("CMS unavailable");

      return { orderId: Number(reference), outcome: reference === "1" ? "succeeded" : "pending", reason: null, };
    },
    listStale: async () => [
      { provider: "zibal", providerReference: "1", },
      { provider: "zibal", providerReference: "2", },
      { provider: "zibal", providerReference: "3", }
    ],
  });

  assert.deepEqual(summary, { completed: 1, failed: 2, scanned: 3, });
  assert.deepEqual(completed, ["1", "2", "3"]);
});
