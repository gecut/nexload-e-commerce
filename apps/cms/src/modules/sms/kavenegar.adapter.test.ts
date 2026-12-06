import assert from "node:assert/strict";
import test from "node:test";

import {
  buildLookupRequest,
  fetchCredit,
  interpretLookupResponse,
  providerResponseLog,
  sendLookup,
} from "./kavenegar.adapter";

const lookupInput = {
  apiKey: "KEY",
  receptor: "+989123456789",
  template: "otp-login",
  tokens: { token: "123456", },
};

function rejectingFetch(error: unknown): typeof fetch {
  return (() => Promise.reject(error)) as unknown as typeof fetch;
}

function brokenBodyFetch(status: number): typeof fetch {
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      controller.error(new TypeError("terminated"));
    },
  });

  return (() => Promise.resolve(new Response(body, { status, }))) as unknown as typeof fetch;
}

function respondingFetch(status: number, body: string): typeof fetch {
  return (() => Promise.resolve(new Response(body, { status, }))) as unknown as typeof fetch;
}

test("buildLookupRequest puts the key in the path and the normalized receptor in the body", () => {
  const request = buildLookupRequest(lookupInput);

  assert.equal(request.url, "https://api.kavenegar.com/v1/KEY/verify/lookup.json");
  assert.equal(request.body.toString(), "receptor=09123456789&template=otp-login&token=123456");
});

test("buildLookupRequest appends only the defined extra tokens in a fixed order", () => {
  const request = buildLookupRequest({
    ...lookupInput,
    baseUrl: "http://localhost:4010",
    tokens: { token: "a", token10: "c", token2: "b", },
  });

  assert.equal(request.url, "http://localhost:4010/v1/KEY/verify/lookup.json");
  assert.equal(request.body.toString(), "receptor=09123456789&template=otp-login&token=a&token2=b&token10=c");
});

test("buildLookupRequest encodes the key as one path segment", () => {
  const request = buildLookupRequest({ ...lookupInput, apiKey: "a/b?c", });

  assert.equal(request.url, "https://api.kavenegar.com/v1/a%2Fb%3Fc/verify/lookup.json");
});

test("buildLookupRequest rejects an invalid receptor", () => {
  assert.throws(
    () => buildLookupRequest({ ...lookupInput, receptor: "123", }),
    { message: "SMS_RECEPTOR_INVALID", },
  );
});

test("interpretLookupResponse classifies provider answers", () => {
  assert.deepEqual(
    interpretLookupResponse(200, { entries: [{ messageid: 987, }], return: { status: 200, }, }),
    { kind: "sent", messageId: "987", },
  );
  assert.deepEqual(
    interpretLookupResponse(200, { entries: { messageid: 987, }, return: { status: 200, }, }),
    { kind: "sent", messageId: "987", },
  );
  assert.deepEqual(
    interpretLookupResponse(200, { entries: [], return: { status: 200, }, }),
    { kind: "uncertain", },
  );
  assert.deepEqual(interpretLookupResponse(418, { return: { status: 418, }, }), { code: 418, kind: "refused", });
  assert.deepEqual(interpretLookupResponse(502, null), { kind: "unreachable", });
  assert.deepEqual(interpretLookupResponse(200, "garbage"), { kind: "uncertain", });
  assert.deepEqual(interpretLookupResponse(403, null), { code: 403, kind: "refused", });
});

test("sendLookup maps a network failure to unreachable", async () => {
  assert.deepEqual(
    await sendLookup(lookupInput, rejectingFetch(new TypeError("fetch failed"))),
    { kind: "unreachable", },
  );
});

test("sendLookup maps a timeout to uncertain", async () => {
  assert.deepEqual(
    await sendLookup(lookupInput, rejectingFetch(new DOMException("timed out", "TimeoutError"))),
    { kind: "uncertain", },
  );
});

test("sendLookup maps an unknown rejection to uncertain", async () => {
  assert.deepEqual(
    await sendLookup(lookupInput, rejectingFetch(new Error("boom"))),
    { kind: "uncertain", },
  );
});

test("sendLookup posts the form body and reads the message id", async () => {
  const calls: { init: RequestInit; url: string }[] = [];
  const fetchImplementation = ((url: string, init: RequestInit) => {
    calls.push({ init, url, });

    return Promise.resolve(Response.json({
      entries: [{ messageid: 42, }],
      return: { status: 200, },
    }));
  }) as unknown as typeof fetch;

  assert.deepEqual(await sendLookup(lookupInput, fetchImplementation), { kind: "sent", messageId: "42", });
  assert.equal(calls.length, 1);
  const [call] = calls;

  assert.ok(call);
  assert.equal(call.url, "https://api.kavenegar.com/v1/KEY/verify/lookup.json");
  assert.equal(call.init.method, "POST");
  assert.equal(String(call.init.body), "receptor=09123456789&template=otp-login&token=123456");
  assert.ok(call.init.signal instanceof AbortSignal);
});

test("sendLookup and fetchCredit use an injected base url", async () => {
  const urls: string[] = [];
  const fetchImplementation = ((url: string) => {
    urls.push(url);

    return Promise.resolve(Response.json({
      entries: { messageid: 1, remaincredit: 5, },
      return: { status: 200, },
    }));
  }) as unknown as typeof fetch;
  const options = { baseUrl: "http://127.0.0.1:4010", };

  await sendLookup(lookupInput, fetchImplementation, options);
  await fetchCredit("KEY", fetchImplementation, options);
  assert.deepEqual(urls, [
    "http://127.0.0.1:4010/v1/KEY/verify/lookup.json",
    "http://127.0.0.1:4010/v1/KEY/account/info.json",
  ]);
});

test("sendLookup treats an unparsable 5xx body as unreachable", async () => {
  assert.deepEqual(await sendLookup(lookupInput, respondingFetch(503, "<html>")), { kind: "unreachable", });
});

test("sendLookup maps a body read failure after a 2xx or 4xx answer to uncertain", async () => {
  assert.deepEqual(await sendLookup(lookupInput, brokenBodyFetch(200)), { kind: "uncertain", });
  assert.deepEqual(await sendLookup(lookupInput, brokenBodyFetch(400)), { kind: "uncertain", });
});

test("sendLookup classifies a body read failure after a 5xx answer by its status", async () => {
  assert.deepEqual(await sendLookup(lookupInput, brokenBodyFetch(502)), { kind: "unreachable", });
});

test("fetchCredit returns the remaining credit", async () => {
  const fetchImplementation = respondingFetch(
    200,
    JSON.stringify({ entries: { remaincredit: 125_000, }, return: { status: 200, }, }),
  );

  assert.equal(await fetchCredit("KEY", fetchImplementation), 125_000);
});

test("fetchCredit returns null when the provider fails", async () => {
  assert.equal(await fetchCredit("KEY", rejectingFetch(new TypeError("fetch failed"))), null);
  assert.equal(await fetchCredit("KEY", respondingFetch(401, JSON.stringify({ return: { status: 401, }, }))), null);
});

test("providerResponseLog maps each send result to the log vocabulary", () => {
  assert.deepEqual(providerResponseLog({ kind: "sent", messageId: "1", }), { level: "info", outcome: "success", });
  assert.deepEqual(providerResponseLog({ code: 418, kind: "refused", }), { level: "warn", outcome: "failure", });
  assert.deepEqual(providerResponseLog({ kind: "unreachable", }), { level: "warn", outcome: "retry", });
  assert.deepEqual(providerResponseLog({ kind: "uncertain", }), { level: "warn", outcome: "failure", });
});
