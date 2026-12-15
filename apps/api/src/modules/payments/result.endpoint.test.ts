import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { beforeEach, test } from "node:test";

import { captureLogs, type LogCapture } from "@repo/observability/testing";

import type { DescribeAttemptOutput } from "./_result-mapping.util";

import { createPaymentResultHandler, PAYMENT_RESULT_PATH } from "./result.endpoint";

const WEB = "https://shop.test";
const booked: DescribeAttemptOutput = {
  attemptStatus: "paid",
  rejectionReason: null,
  settlement: "paid",
  target: { orderId: 7, purpose: "full", targetType: "order", },
};

let described: string[];
let logs: LogCapture;

beforeEach(() => {
  described = [];
  logs = captureLogs("api");
});

function setup (describeAttempt?: (attemptId: string) => Promise<DescribeAttemptOutput>) {
  return createPaymentResultHandler({
    describeAttempt: describeAttempt ?? (async (attemptId) => {
      described.push(attemptId);

      return booked;
    }),
    resultBaseUrl: WEB,
  });
}

function freshClient (): string {
  return `10.0.1.${randomUUID()}`;
}

function result (query: string): Request {
  return new Request(`https://api.test${PAYMENT_RESULT_PATH}${query}`);
}

function redirect (response: Response): string {
  assert.equal(response.status, 303);
  assert.equal(response.headers.get("cache-control"), "no-store");

  return response.headers.get("location") ?? "";
}

test("a paid attempt redirects to the mapped web result", async () => {
  const location = redirect(await setup()(result("?attemptId=42&status=paid"), freshClient()));

  assert.equal(location, `${WEB}/payment/result?outcome=succeeded&target=order&orderId=7`);
  assert.deepEqual(described, ["42"]);
});

test("a custom-order deposit keeps today's query", async () => {
  const handle = setup(async () => ({ ...booked, target: { customOrderId: 12, purpose: "deposit", targetType: "custom-order", }, }));
  const location = redirect(await handle(result("?attemptId=42&status=paid"), freshClient()));

  assert.equal(location, `${WEB}/payment/result?outcome=succeeded&target=custom-order&customOrderId=12&purpose=deposit`);
});

for (const query of ["", "?status=paid", "?attemptId=abc&status=paid", "?attemptId=42", "?attemptId=42&status=won", "?attemptId=1234567890123&status=paid"]) {
  test(`a malformed query "${query}" redirects as error without any CMS call`, async () => {
    const location = redirect(await setup()(result(query), freshClient()));

    assert.equal(location, `${WEB}/payment/result?outcome=error`);
    assert.deepEqual(described, []);
  });
}

test("status=error redirects as error without any CMS call", async () => {
  const location = redirect(await setup()(result("?attemptId=42&status=error"), freshClient()));

  assert.equal(location, `${WEB}/payment/result?outcome=error`);
  assert.deepEqual(described, []);
});

test("a CMS that cannot describe the attempt redirects as error and is logged once", async () => {
  const handle = setup(async () => { throw new Error("CMS unavailable"); });
  const location = redirect(await handle(result("?attemptId=42&status=paid"), freshClient()));

  assert.equal(location, `${WEB}/payment/result?outcome=error`);
  assert.equal(logs.records().length, 1);
  assert.equal(logs.records()[0]?.event, "payment.result.describe_failed");
});

test("the 61st result in a minute from one client redirects as error without any CMS call", async () => {
  const handle = setup();
  const client = freshClient();

  for (let index = 0; index < 60; index += 1) await handle(result("?attemptId=42&status=paid"), client);
  described = [];

  assert.equal(redirect(await handle(result("?attemptId=42&status=paid"), client)), `${WEB}/payment/result?outcome=error`);
  assert.deepEqual(described, []);
});
