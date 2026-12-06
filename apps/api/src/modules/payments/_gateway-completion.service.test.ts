import assert from "node:assert/strict";
import test from "node:test";

import { captureLogs } from "@repo/observability/testing";

import { createGatewayPaymentCompleter, type GatewayPaymentDeps } from "./_gateway-completion.service";

type Prepared = Awaited<ReturnType<GatewayPaymentDeps["prepare"]>>;
type RecordInput = Parameters<GatewayPaymentDeps["record"]>[0];

const verifyDecision: Prepared = {
  amount: 500_000,
  decision: "verify",
  orderId: 7,
  outcome: null,
  reason: null,
};

test("a refused payment never reaches the gateway", async () => {
  const calls: string[] = [];
  const complete = createGatewayPaymentCompleter({
    prepare: async () => ({ amount: null, decision: "reject", orderId: 7, outcome: null, reason: "order-expired", }),
    record: async () => {
      calls.push("record");

      return { orderId: 7, status: "succeeded", };
    },
    verifyAtGateway: async () => {
      calls.push("verify");

      return { amountInRial: 0, captured: false, providerData: {}, };
    },
  });

  assert.deepEqual(await complete("123"), { orderId: 7, outcome: "rejected", reason: "order-expired", });
  assert.deepEqual(calls, []);
});

test("a captured payment is recorded in Toman", async () => {
  const recorded: RecordInput[] = [];
  const complete = createGatewayPaymentCompleter({
    prepare: async () => verifyDecision,
    record: async (input) => {
      recorded.push(input);

      return { orderId: 7, status: "succeeded", };
    },
    verifyAtGateway: async () => ({ amountInRial: 5_000_000, captured: true, providerData: { result: 100, }, }),
  });

  assert.deepEqual(await complete("123"), { orderId: 7, outcome: "succeeded", reason: null, });
  assert.deepEqual(recorded, [{ captured: true, providerData: { result: 100, }, reference: "123", verifiedAmountInToman: 500_000, }]);
});

test("an uncaptured payment is recorded as failed", async () => {
  const recorded: RecordInput[] = [];
  const complete = createGatewayPaymentCompleter({
    prepare: async () => verifyDecision,
    record: async (input) => {
      recorded.push(input);

      return { orderId: 7, status: "failed", };
    },
    verifyAtGateway: async () => ({ amountInRial: null, captured: false, providerData: { result: 202, }, }),
  });

  assert.deepEqual(await complete("123"), { orderId: 7, outcome: "failed", reason: null, });
  assert.deepEqual(recorded, [{ captured: false, providerData: { result: 202, }, reference: "123", verifiedAmountInToman: 500_000, }]);
});

test("a failure after capture reports pending and does not throw", async () => {
  const capture = captureLogs("api");
  const complete = createGatewayPaymentCompleter({
    prepare: async () => verifyDecision,
    record: async () => { throw new Error("CMS unavailable"); },
    verifyAtGateway: async () => ({ amountInRial: 5_000_000, captured: true, providerData: {}, }),
  });

  assert.deepEqual(await complete("123"), { orderId: 7, outcome: "pending", reason: null, });
  assert.equal(capture.records().length, 1);
});

test("a gateway failure reports pending, records nothing and logs once", async () => {
  const capture = captureLogs("api");
  const calls: string[] = [];
  const complete = createGatewayPaymentCompleter({
    prepare: async () => verifyDecision,
    record: async () => {
      calls.push("record");

      return { orderId: 7, status: "succeeded", };
    },
    verifyAtGateway: async () => { throw new Error("Zibal unreachable"); },
  });

  assert.deepEqual(await complete("123"), { orderId: 7, outcome: "pending", reason: null, });
  assert.deepEqual(calls, []);
  const records = capture.records();

  assert.equal(records.length, 1);
  assert.equal(records[0]?.event, "payment.verification.record_failed");
});

test("a captured amount that is not whole Toman reports pending and records nothing", async () => {
  const capture = captureLogs("api");
  const calls: string[] = [];
  const complete = createGatewayPaymentCompleter({
    prepare: async () => verifyDecision,
    record: async () => {
      calls.push("record");

      return { orderId: 7, status: "succeeded", };
    },
    verifyAtGateway: async () => ({ amountInRial: 5_000_005, captured: true, providerData: {}, }),
  });

  assert.deepEqual(await complete("123"), { orderId: 7, outcome: "pending", reason: null, });
  assert.deepEqual(calls, []);
  assert.equal(capture.records().length, 1);
});

test("a callback during another verification reports pending", async () => {
  const calls: string[] = [];
  const complete = createGatewayPaymentCompleter({
    prepare: async () => ({ amount: 500_000, decision: "in-progress", orderId: 7, outcome: null, reason: null, }),
    record: async () => {
      calls.push("record");

      return { orderId: 7, status: "succeeded", };
    },
    verifyAtGateway: async () => {
      calls.push("verify");

      return { amountInRial: 5_000_000, captured: true, providerData: {}, };
    },
  });

  assert.deepEqual(await complete("123"), { orderId: 7, outcome: "pending", reason: null, });
  assert.deepEqual(calls, []);
});

test("a reloaded callback reports the stored result", async () => {
  const calls: string[] = [];
  const complete = createGatewayPaymentCompleter({
    prepare: async () => ({ amount: 500_000, decision: "already-recorded", orderId: 7, outcome: "succeeded", reason: null, }),
    record: async () => {
      calls.push("record");

      return { orderId: 7, status: "succeeded", };
    },
    verifyAtGateway: async () => {
      calls.push("verify");

      return { amountInRial: 5_000_000, captured: true, providerData: {}, };
    },
  });

  assert.deepEqual(await complete("123"), { orderId: 7, outcome: "succeeded", reason: null, });
  assert.deepEqual(calls, []);
});
