import assert from "node:assert/strict";
import { test } from "node:test";

import { cmsOperations } from "@repo/contracts/cms";

import { createOperationsClient } from "@nexload-sdk/payload-operations/client";
import { isTimeoutError } from "@nexload-sdk/payload-operations/plugins/timeout";

import { operationTimeoutPlugin } from "./_operation-timeout.util";

const returnRequest = {
  customerId: 7, description: "دوخت باز شده است", orderId: 41, orderItemId: 5, photos: [], quantity: 1, reason: "defect" as const,
};

/** A CMS that answers after 60 ms, or fails at once when the call is aborted. The answer itself does not matter. */
const slowFetch = ((_url: string, init?: RequestInit) => new Promise<Response>((resolve, reject) => {
  const answer = setTimeout(() => { resolve(new Response("{}", { status: 500, })); }, 60);

  init?.signal?.addEventListener("abort", () => {
    clearTimeout(answer);
    reject(init.signal?.reason as Error);
  });
})) as typeof fetch;

const operations = createOperationsClient({
  baseURL: "http://cms.test",
  fetch: slowFetch,
  operations: cmsOperations,
  plugins: [operationTimeoutPlugin({ longMs: 5_000, longOperations: ["returns.create"], timeoutMs: 20, })],
});

async function timesOut (call: Promise<unknown>): Promise<boolean> {
  try {
    await call;

    return false;
  } catch (error) {
    return isTimeoutError(error);
  }
}

test("a named operation gets the long timeout and every other one the short timeout", async () => {
  assert.equal(await timesOut(operations.returns.create(returnRequest)), false);
  assert.equal(await timesOut(operations.returns.options({ customerId: 7, orderId: 41, })), true);
});
