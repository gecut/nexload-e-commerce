import assert from "node:assert/strict";
import test from "node:test";

import type { ApiFetchLog } from "./_api-fetch.adapter";

type ModuleMocker = { module: (specifier: string, factory: () => Record<string, unknown>) => void };

// "bun:test" is loaded through a variable so the web tsconfig needs no Bun types.
const bunTestSpecifier = "bun:test";
const { mock } = await import(bunTestSpecifier) as { mock: ModuleMocker };

mock.module("server-only", () => ({}));
const { createApiFetch } = await import("./_api-fetch.adapter");

type LoggedCall = { error?: unknown; fields: Record<string, unknown>; kind: "error" | "trace"; message: string };

function recorder(): { calls: LoggedCall[]; log: ApiFetchLog } {
  const calls: LoggedCall[] = [];

  return {
    calls,
    log: {
      error: (fields, error, message) => { calls.push({ error, fields, kind: "error", message }); },
      trace: (fields, message) => { calls.push({ fields, kind: "trace", message }); },
    },
  };
}

const request = () => new Request("http://api.test/rpc/auth/me", { headers: { cookie: "nexload_sid=secret" } });

test("the api fetch never caches and passes a successful response through without a log", async () => {
  const { calls, log } = recorder();
  let seenInit: RequestInit | undefined;
  const apiFetch = createApiFetch({
    fetch: (_request, init) => {
      seenInit = init;

      return Promise.resolve(new Response("{}", { status: 200 }));
    },
    log,
    timeoutMs: 5_000,
    traceId: "trace-1",
  });

  const response = await apiFetch(request(), {}, {}, ["auth", "me"], {});

  assert.equal(response.status, 200);
  assert.ok(seenInit);
  assert.equal(seenInit.cache, "no-store");
  assert.ok(seenInit.signal instanceof AbortSignal);
  assert.deepEqual(calls, []);
});

test("the api fetch aborts a call that runs past the timeout and logs it once as an error", async () => {
  const { calls, log } = recorder();
  const apiFetch = createApiFetch({
    fetch: (_request, init) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
    }),
    log,
    timeoutMs: 20,
    traceId: "trace-1",
  });

  await assert.rejects(apiFetch(request(), {}, {}, ["cart", "get"], {}), { name: "TimeoutError" });

  assert.equal(calls.length, 1);
  const [call] = calls;
  assert.ok(call);
  assert.equal(call.kind, "error");
  assert.equal(call.fields.event, "web.api.call.failed");
  assert.equal(call.fields.operation, "cart.get");
  assert.equal(call.fields.traceId, "trace-1");
  assert.equal(call.fields.status, undefined);
  assert.equal(typeof call.fields.durationMs, "number");
});

test("the api fetch logs a 5xx response once as an error with its status", async () => {
  const { calls, log } = recorder();
  const apiFetch = createApiFetch({
    fetch: () => Promise.resolve(new Response("{}", { status: 503 })),
    log,
    timeoutMs: 5_000,
    traceId: "trace-1",
  });

  const response = await apiFetch(request(), {}, {}, ["checkout", "start"], {});

  assert.equal(response.status, 503);
  assert.equal(calls.length, 1);
  const [call] = calls;
  assert.ok(call);
  assert.equal(call.kind, "error");
  assert.equal(call.fields.operation, "checkout.start");
  assert.equal(call.fields.status, 503);
  assert.equal(call.fields.outcome, undefined);
  assert.doesNotMatch(JSON.stringify(call), /secret/);
});

test("the api fetch records an expected 401 on auth.me as a trace, not an error", async () => {
  const { calls, log } = recorder();
  const apiFetch = createApiFetch({
    fetch: () => Promise.resolve(new Response("{}", { status: 401 })),
    log,
    timeoutMs: 5_000,
    traceId: "trace-1",
  });

  await apiFetch(request(), {}, {}, ["auth", "me"], {});

  assert.equal(calls.length, 1);
  const [call] = calls;
  assert.ok(call);
  assert.equal(call.kind, "trace");
  assert.equal(call.fields.event, "web.api.call.rejected");
  assert.equal(call.fields.operation, "auth.me");
  assert.equal(call.fields.status, 401);
  assert.equal(call.fields.outcome, "error");
});

test("a call that Next.js ends with its prerender passes through without a log line", async () => {
  const { calls, log } = recorder();
  const ended = Object.assign(new Error("fetch() rejects when the prerender is complete"), { digest: "HANGING_PROMISE_REJECTION" });
  const apiFetch = createApiFetch({ fetch: () => Promise.reject(ended), log, timeoutMs: 5_000, traceId: "trace-1" });

  await assert.rejects(apiFetch(request(), {}, {}, ["cart", "get"], {}), ended);
  assert.deepEqual(calls, []);
});
