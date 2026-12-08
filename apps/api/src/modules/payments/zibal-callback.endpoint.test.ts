import assert from "node:assert/strict";
import test from "node:test";

import { paymentResultOutcomeSchema } from "@repo/contracts/cms";
import { captureLogs } from "@repo/observability/testing";

import { createZibalCallbackHandler, type ZibalCallbackDeps } from "./zibal-callback.endpoint";

const BASE = "https://shop.test";
const orderTarget = { orderId: 7, purpose: "full", targetType: "order", } as const;

function setup (overrides: Partial<ZibalCallbackDeps> = {}) {
  const calls: string[] = [];
  const deps: ZibalCallbackDeps = {
    allow: () => true,
    complete: async (trackId) => {
      calls.push(`complete:${trackId}`);

      return { outcome: "succeeded", reason: null, target: orderTarget, };
    },
    recordGatewayFailure: async (input) => {
      calls.push(`failure:${input.providerReference}`);
    },
    resultBaseUrl: BASE,
    ...overrides,
  };

  return { calls, handle: createZibalCallbackHandler(deps), };
}

function callback (query: string): Request {
  return new Request(`https://api.test/rpc/payments/callback/zibal${query}`);
}

function location (response: Response): URL {
  assert.equal(response.status, 303);

  return new URL(response.headers.get("location") ?? "");
}

test("a callback without a trackId redirects as error and calls nothing", async () => {
  captureLogs("api");
  const { calls, handle, } = setup();
  const target = location(await handle(callback("?success=1"), undefined));

  assert.equal(target.searchParams.get("outcome"), "error");
  assert.deepEqual(calls, []);
});

test("every outcome the callback emits is one the web result page reads", async () => {
  const emitted: (null | string)[] = [];

  for (const [query, overrides] of [
    ["?success=1", {}],
    ["?trackId=55&success=1", { allow: () => false, }],
    ["?trackId=55&success=0", {}],
    ["?trackId=55&success=1", {}],
    ["?trackId=55&success=1", { complete: async () => ({ outcome: "failed" as const, reason: null, target: orderTarget, }), }],
    ["?trackId=55&success=1", { complete: async () => ({ outcome: "pending" as const, reason: null, target: orderTarget, }), }],
    ["?trackId=55&success=1", { complete: async () => ({ outcome: "rejected" as const, reason: "order-expired" as const, target: orderTarget, }), }],
    ["?trackId=55&success=1", { complete: async () => { throw new Error("CMS unavailable"); }, }],
  ] as const) {
    captureLogs("api");
    const { handle, } = setup(overrides);

    emitted.push(location(await handle(callback(query), undefined)).searchParams.get("outcome"));
  }

  for (const outcome of emitted) {
    assert.equal(paymentResultOutcomeSchema.safeParse(outcome).success, true, `unread outcome ${String(outcome)}`);
  }
  assert.deepEqual([...new Set(emitted)].sort(), ["cancelled", "error", "failed", "pending", "rejected", "succeeded"]);
});

test("a rate-limited callback redirects as error without any CMS call", async () => {
  const { calls, handle, } = setup({ allow: () => false, });
  const failing = location(await handle(callback("?trackId=55&success=0"), undefined));
  const completing = location(await handle(callback("?trackId=55&success=1"), undefined));

  assert.equal(failing.searchParams.get("outcome"), "error");
  assert.equal(completing.searchParams.get("outcome"), "error");
  assert.deepEqual(calls, []);
});

test("a callback without success=1 records the failure and redirects as cancelled", async () => {
  const { calls, handle, } = setup();
  const target = location(await handle(callback("?trackId=55&success=0&status=3"), undefined));

  assert.equal(target.searchParams.get("outcome"), "cancelled");
  assert.deepEqual(calls, ["failure:55"]);
});

test("a failure that cannot be recorded still shows cancelled and is logged once", async () => {
  const capture = captureLogs("api");
  const { handle, } = setup({
    recordGatewayFailure: async () => { throw new Error("CMS unavailable"); },
  });
  const target = location(await handle(callback("?trackId=55&success=0"), undefined));

  assert.equal(target.searchParams.get("outcome"), "cancelled");
  assert.equal(capture.records().length, 1);
  assert.equal(capture.records()[0]?.event, "payment.gateway_failure.record_failed");
});

test("success=1 goes to the completer whatever the status", async () => {
  for (const status of ["1", "2", undefined]) {
    const { calls, handle, } = setup();
    const query = status === undefined ? "?trackId=55&success=1" : `?trackId=55&success=1&status=${status}`;
    const target = location(await handle(callback(query), undefined));

    assert.equal(target.searchParams.get("outcome"), "succeeded");
    assert.equal(target.searchParams.get("target"), "order");
    assert.equal(target.searchParams.get("orderId"), "7");
    assert.deepEqual(calls, ["complete:55"]);
  }
});

test("a refused payment carries its reason to the result page", async () => {
  const { handle, } = setup({
    complete: async () => ({ outcome: "rejected", reason: "order-expired", target: orderTarget, }),
  });
  const target = location(await handle(callback("?trackId=55&success=1"), undefined));

  assert.equal(target.searchParams.get("outcome"), "rejected");
  assert.equal(target.searchParams.get("reason"), "order-expired");
});

test("a completer that throws redirects as error and is logged once", async () => {
  const capture = captureLogs("api");
  const { handle, } = setup({ complete: async () => { throw new Error("CMS unavailable"); }, });
  const target = location(await handle(callback("?trackId=55&success=1"), undefined));

  assert.equal(target.searchParams.get("outcome"), "error");
  assert.equal(capture.records().length, 1);
  assert.equal(capture.records()[0]?.event, "api.payment-callback");
});

test("a custom-order payment redirects with its custom order and purpose", async () => {
  const { handle, } = setup({
    complete: async () => ({
      outcome: "succeeded",
      reason: null,
      target: { customOrderId: 12, purpose: "deposit", targetType: "custom-order", },
    }),
  });
  const target = location(await handle(callback("?trackId=55&success=1"), undefined));

  assert.equal(target.pathname, "/payment/result");
  assert.equal(target.search, "?outcome=succeeded&target=custom-order&customOrderId=12&purpose=deposit");
});
