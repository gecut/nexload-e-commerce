import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { beforeEach, test } from "node:test";

import { captureLogs, type LogCapture } from "@repo/observability/testing";

import { CMSOperationError } from "@nexload-sdk/payload-operations/errors";

import type { DescribeAttemptOutput } from "./_result-mapping.util";

import { SESSION_COOKIE } from "../../shared/lib/session-cookie.util";
import { signSession } from "../../shared/lib/session.util";
import { createPaymentResultHandler, PAYMENT_RESULT_PATH } from "./result.endpoint";

const WEB = "https://shop.test";
const booked: DescribeAttemptOutput = {
  attemptStatus: "paid",
  rejectionReason: null,
  settlement: "paid",
  target: { orderId: 7, purpose: "full", targetType: "order", },
};

const OWNER = 7;

let described: { attemptId: string; customerId: number }[];
let logs: LogCapture;

beforeEach(() => {
  described = [];
  logs = captureLogs("api");
});

/** Stands in for CMS: only the owner's attempt is described; anyone else gets `NOT_FOUND`, as CMS answers. */
async function ownerOnly (input: { attemptId: string; customerId: number }): Promise<DescribeAttemptOutput> {
  described.push(input);
  if (input.customerId !== OWNER) {
    throw new CMSOperationError({ code: "NOT_FOUND", defined: true, message: "Not found", status: 404, });
  }

  return booked;
}

function setup (describeAttempt: (input: { attemptId: string; customerId: number }) => Promise<DescribeAttemptOutput> = ownerOnly) {
  return createPaymentResultHandler({
    describeAttempt,
    resultBaseUrl: WEB,
  });
}

function freshClient (): string {
  return `10.0.1.${randomUUID()}`;
}

function sessionOf (userId: number): string {
  return `${SESSION_COOKIE}=${signSession({ displayName: null, phone: "+989120000000", profileComplete: true, sessionVersion: 1, userId, })}`;
}

function result (query: string, cookie: string | null = sessionOf(OWNER)): Request {
  return new Request(`https://api.test${PAYMENT_RESULT_PATH}${query}`, cookie ? { headers: { cookie, }, } : {});
}

function redirect (response: Response): string {
  assert.equal(response.status, 303);
  assert.equal(response.headers.get("cache-control"), "no-store");

  return response.headers.get("location") ?? "";
}

test("the owner's paid attempt redirects to the mapped web result", async () => {
  const location = redirect(await setup()(result("?attemptId=42&status=paid"), freshClient()));

  assert.equal(location, `${WEB}/payment/result?outcome=succeeded&target=order&orderId=7`);
  assert.deepEqual(described, [{ attemptId: "42", customerId: OWNER, }]);
});

test("another customer's attempt redirects as error with no ids", async () => {
  const location = redirect(await setup()(result("?attemptId=42&status=paid", sessionOf(8)), freshClient()));

  assert.equal(location, `${WEB}/payment/result?outcome=error`);
  assert.deepEqual(described, [{ attemptId: "42", customerId: 8, }]);
  assert.equal(logs.records().some(({ event, }) => event === "payment.result.describe_failed"), false);
});

for (const [name, cookie] of [["no session", null], ["a forged session", `${SESSION_COOKIE}=not-a-token`]] as const) {
  test(`${name} redirects as error without any CMS call`, async () => {
    const location = redirect(await setup()(result("?attemptId=42&status=paid", cookie), freshClient()));

    assert.equal(location, `${WEB}/payment/result?outcome=error`);
    assert.deepEqual(described, []);
  });
}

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
