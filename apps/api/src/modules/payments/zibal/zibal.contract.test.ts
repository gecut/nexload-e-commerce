import assert from "node:assert/strict";
import test, { describe } from "node:test";

import { zibalDescriptor } from "@repo/contracts/payment-descriptors";

import { runAdapterContract } from "@nexload-sdk/payment/testing";
import { money } from "@nexload-sdk/persian";

import { zibalAdapter } from "./zibal.adapter";

const verifyUrl = "https://gateway.zibal.ir/v1/verify";
const inquiryUrl = "https://gateway.zibal.ir/v1/inquiry";
const requestUrl = "https://gateway.zibal.ir/v1/request";
const attempt = { authority: "9900", id: "attempt-1" };

const ok = (body: unknown) => ({ body, status: 200 });

runAdapterContract(test, {
  adapter: zibalAdapter,
  credentials: { merchant: "zibal" },
  fixtures: [
    {
      call: "request",
      ctx: { amount: money(12_000, "IRT") },
      expect: { authority: "9900", "redirect.method": "GET", "redirect.url": "https://gateway.zibal.ir/start/9900" },
      http: [{ method: "POST", response: ok({ message: "success", result: 100, trackId: 9900 }), url: requestUrl }],
      name: "request 100 redirects to the start URL",
    },
    {
      call: "verify",
      ctx: { attempt, amount: money(12_000, "IRT") },
      expect: { refNumber: "5001", status: "paid", "verifiedAmount.amount": 120_000, "verifiedAmount.unit": "IRR" },
      http: [{ method: "POST", response: ok({ amount: 120_000, refNumber: 5001, result: 100, status: 1 }), url: verifyUrl }],
      name: "verify 100 is paid",
    },
    {
      call: "verify",
      ctx: { attempt },
      expect: { status: "already-verified", "verifiedAmount.amount": 120_000 },
      http: [{ method: "POST", response: ok({ amount: 120_000, result: 201 }), url: verifyUrl }],
      name: "verify 201 is already verified",
    },
    {
      call: "verify",
      ctx: { attempt },
      expect: { status: "retryable" },
      http: [{ method: "POST", response: ok({ result: 201 }), url: verifyUrl }],
      name: "verify 201 without an amount is retryable",
    },
    {
      call: "verify",
      ctx: { attempt },
      expect: { status: "retryable" },
      http: [{ method: "POST", response: ok({ amount: 1.5, result: 100 }), url: verifyUrl }],
      name: "verify 100 with a fractional amount is retryable",
    },
    {
      call: "verify",
      ctx: { attempt },
      expect: { status: "cancelled" },
      http: [{ method: "POST", response: ok({ result: 202, status: 3 }), url: verifyUrl }],
      name: "verify 202 with status 3 is cancelled",
    },
    {
      call: "inquiry",
      ctx: { attempt },
      expect: { status: "already-verified", "verifiedAmount.amount": 120_000 },
      http: [{ method: "POST", response: ok({ amount: 120_000, result: 100, status: 1 }), url: inquiryUrl }],
      name: "inquiry status 1 is already verified",
    },
    {
      call: "inquiry",
      ctx: { attempt },
      expect: { status: "paid", "verifiedAmount.amount": 120_000 },
      http: [
        { method: "POST", response: ok({ amount: 120_000, result: 100, status: 2 }), url: inquiryUrl },
        { method: "POST", response: ok({ amount: 120_000, result: 100, status: 1 }), url: verifyUrl },
      ],
      name: "inquiry status 2 runs verify",
    },
    {
      call: "inquiry",
      ctx: { attempt },
      expect: { status: "pending" },
      http: [{ method: "POST", response: ok({ result: 100, status: -1 }), url: inquiryUrl }],
      name: "inquiry status -1 is pending",
    },
    {
      call: "parseCallback",
      ctx: {},
      expect: { authority: "9900", outcomeHint: "success" },
      name: "callback success",
      request: { url: "https://example.invalid/callback?trackId=9900&success=1&status=2" },
    },
    {
      call: "parseCallback",
      ctx: {},
      expect: { authority: "9900", outcomeHint: "cancelled" },
      name: "callback cancelled",
      request: { url: "https://example.invalid/callback?trackId=9900&success=0&status=3" },
    },
  ],
});

type Recorded = { body: Record<string, unknown>; url: string };

function recordingFetch (answer: unknown, recorded: Recorded[]): typeof fetch {
  return (async (input: Request | string | URL, init?: RequestInit) => {
    recorded.push({ body: JSON.parse(String(init?.body)) as Record<string, unknown>, url: String(input) });

    return new Response(JSON.stringify(answer), { status: 200 });
  }) as typeof fetch;
}

function sent (recorded: Recorded[]): Recorded {
  const [first] = recorded;

  assert.ok(first);

  return first;
}

function contextFor (fetchImpl: typeof fetch, overrides: Record<string, unknown> = {}) {
  return {
    amount: money(12_000, "IRT"),
    attempt: { id: "attempt-1" },
    callbackUrl: "https://shop.example/payment/callback",
    credentials: { merchant: "live-merchant" },
    fetch: fetchImpl,
    logger: { } as never,
    mode: "sandbox" as const,
    signal: AbortSignal.timeout(5000),
    ...overrides,
  };
}

describe("zibal wire format", () => {
  test("only the sandbox merchant counts as test credentials", () => {
    const { testCredentials } = zibalDescriptor;

    assert.ok(testCredentials);
    assert.equal(testCredentials({ merchant: "zibal" }), true);
    assert.equal(testCredentials({ merchant: "real-merchant" }), false);
  });

  test("request sends Rial (Toman x 10), the attempt id and the sandbox merchant", async () => {
    const recorded: Recorded[] = [];

    await zibalAdapter.request(contextFor(recordingFetch({ result: 100, trackId: 9900 }, recorded)));

    assert.equal(recorded.length, 1);
    assert.equal(sent(recorded).url, requestUrl);
    assert.deepEqual(sent(recorded).body, {
      amount: 120_000,
      callbackUrl: "https://shop.example/payment/callback",
      merchant: "zibal",
      orderId: "attempt-1",
    });
  });

  test("live mode sends the stored merchant", async () => {
    const recorded: Recorded[] = [];

    await zibalAdapter.request(contextFor(recordingFetch({ result: 100, trackId: 9900 }, recorded), { mode: "live" }));

    assert.equal(sent(recorded).body.merchant, "live-merchant");
  });

  test("an invoice already in Rial is not converted twice", async () => {
    const recorded: Recorded[] = [];

    await zibalAdapter.request(contextFor(recordingFetch({ result: 100, trackId: 1 }, recorded), { amount: money(120_000, "IRR") }));

    assert.equal(sent(recorded).body.amount, 120_000);
  });

  test("request refuses an amount outside Zibal's range before any call", async () => {
    const recorded: Recorded[] = [];

    await assert.rejects(
      zibalAdapter.request(contextFor(recordingFetch({}, recorded), { amount: money(99, "IRT") })),
      { code: "ZIBAL_AMOUNT_OUT_OF_RANGE" },
    );
    assert.equal(recorded.length, 0);
  });

  test("request result 105 throws its code only", async () => {
    await assert.rejects(
      zibalAdapter.request(contextFor(recordingFetch({ message: "merchant secret text", result: 105 }, []))),
      (error: Error & { code?: string }) => error.code === "ZIBAL_REQUEST_105" && error.message === "ZIBAL_REQUEST_105",
    );
  });

  test("request 100 without a trackId throws", async () => {
    await assert.rejects(zibalAdapter.request(contextFor(recordingFetch({ result: 100 }, []))), { code: "ZIBAL_RESPONSE_INVALID" });
  });

  test("an HTTP error throws its status code", async () => {
    const failing = (async () => new Response("secret body", { status: 502 })) as unknown as typeof fetch;

    await assert.rejects(zibalAdapter.verify(contextFor(failing, { attempt: { authority: "9900", id: "a" } })), { code: "ZIBAL_HTTP_502" });
  });

  test("verify sends the numeric trackId and refuses a missing one", async () => {
    const recorded: Recorded[] = [];

    await zibalAdapter.verify(contextFor(recordingFetch({ amount: 120_000, result: 100 }, recorded), { attempt: { authority: "9900", id: "a" } }));
    assert.equal(sent(recorded).body.trackId, 9900);
    await assert.rejects(zibalAdapter.verify(contextFor(recordingFetch({}, recorded))), { code: "ZIBAL_TRACK_ID_INVALID" });
  });

  test("a POST callback is read from the form body", async () => {
    const parsed = await zibalAdapter.parseCallback(new Request("https://shop.example/cb", {
      body: "trackId=7&success=1&status=2",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      method: "POST",
    }));

    assert.deepEqual(parsed, { authority: "7", outcomeHint: "success" });
  });

  test("a callback with neither success nor cancel is failed", async () => {
    assert.deepEqual(await zibalAdapter.parseCallback(new Request("https://shop.example/cb?trackId=7&success=0&status=4")), { authority: "7", outcomeHint: "failed" });
  });

  test("redact drops the merchant", () => {
    assert.deepEqual(zibalAdapter.redact({ merchant: "live-merchant", result: 100 }), { result: 100 });
  });
});
