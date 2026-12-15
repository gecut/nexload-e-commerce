import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { beforeEach, test } from "node:test";

import { captureLogs, type LogCapture } from "@repo/observability/testing";

import { createSdkCallbackHandler, SDK_CALLBACK_PATH } from "./sdk-callback.endpoint";

const WEB = "https://shop.test";
const SDK_REDIRECT = "https://api.test/rpc/payments/result?attemptId=42&status=paid";

type Call = { attemptId: string; method: string; url: string };

let calls: Call[];
let logs: LogCapture;

beforeEach(() => {
  calls = [];
  logs = captureLogs("api");
});

function setup (handleCallback?: (attemptId: string, request: Request) => Promise<Response>) {
  return createSdkCallbackHandler({
    handleCallback: handleCallback ?? (async (attemptId, request) => {
      calls.push({ attemptId, method: request.method, url: request.url, });

      return new Response(
        null, { headers: { "cache-control": "no-store", location: SDK_REDIRECT, }, status: 303, }
      );
    }),
    resultBaseUrl: WEB,
  });
}

/** Each test is its own client, so the rate-limit buckets of one test never touch another. */
function freshClient (): string {
  return `10.0.0.${randomUUID()}`;
}

function errorLocation (response: Response): void {
  assert.equal(response.status, 303);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("location"), `${WEB}/payment/result?outcome=error`);
}

test("the callback path names its attempt id", () => {
  assert.equal(SDK_CALLBACK_PATH.exec("/rpc/payments/callback/zibal/42")?.[1], "42");
  assert.equal(SDK_CALLBACK_PATH.exec("/rpc/payments/callback/zibal/abc"), null);
  assert.equal(SDK_CALLBACK_PATH.exec("/rpc/payments/callback/zibal"), null);
  assert.equal(SDK_CALLBACK_PATH.exec("/rpc/payments/callback/zibal/1234567890123"), null);
});

for (const method of ["GET", "POST"]) {
  test(`a ${method} callback reaches the payment server with its attempt id and request`, async () => {
    const handle = setup();
    const url = "https://api.test/rpc/payments/callback/zibal/42?trackId=9900&success=1&status=2";
    const response = await handle(
      new Request(url, { method, }), "42", freshClient()
    );

    assert.equal(response.status, 303);
    assert.equal(response.headers.get("location"), SDK_REDIRECT);
    assert.deepEqual(calls, [{ attemptId: "42", method, url, }]);
  });
}

test("a non-numeric attempt id redirects as error without reaching the payment server", async () => {
  const handle = setup();
  const response = await handle(
    new Request("https://api.test/rpc/payments/callback/zibal/abc?trackId=9900&success=1"), "abc", freshClient()
  );

  errorLocation(response);
  assert.deepEqual(calls, []);
});

test("the 61st callback in a minute from one client redirects as error without reaching the payment server", async () => {
  const handle = setup();
  const client = freshClient();
  const request = () => new Request("https://api.test/rpc/payments/callback/zibal/42?trackId=9900&success=1");

  for (let index = 0; index < 60; index += 1) {
    assert.equal((await handle(request(), "42", client)).headers.get("location"), SDK_REDIRECT);
  }
  calls = [];
  errorLocation(await handle(request(), "42", client));
  assert.deepEqual(calls, []);
});

test("a payment server that throws redirects as error and is logged once", async () => {
  const handle = setup(async () => { throw new Error("unexpected"); });

  errorLocation(await handle(new Request("https://api.test/rpc/payments/callback/zibal/42"), "42", freshClient()));
  assert.equal(logs.records().length, 1);
  assert.equal(logs.records()[0]?.event, "payment.callback.failed");
});
