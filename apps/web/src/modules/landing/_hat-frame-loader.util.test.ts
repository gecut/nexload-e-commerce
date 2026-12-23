import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";

import { createHatFrameLoader } from "./_hat-frame-loader.util";

const original = { fetch: globalThis.fetch, setTimeout: globalThis.setTimeout };

let requests: { finish: (response: Response) => void; signal: AbortSignal; url: string }[] = [];
let timers: { durationMs: number; run: () => void }[] = [];

const turn = () => new Promise((resolve) => setImmediate(resolve));

beforeEach(() => {
  requests = [];
  timers = [];
  globalThis.fetch = ((url: string, { signal }: { signal: AbortSignal }) =>
    new Promise<Response>((finish, fail) => {
      requests.push({ finish, signal, url });
      signal.addEventListener("abort", () => {
        fail(new DOMException("stopped", "AbortError"));
      });
    })) as unknown as typeof fetch;
  globalThis.setTimeout = ((run: () => void, durationMs: number) =>
    timers.push({ durationMs, run })) as unknown as typeof setTimeout;
});

afterEach(() => {
  Object.assign(globalThis, original);
});

test("a stalled download is stopped and asked for again", async () => {
  const load = createHatFrameLoader(new AbortController().signal);
  const frame = load("/1");

  await turn();
  timers.shift()?.run();
  assert.equal(requests[0]?.signal.aborted, true);

  await turn();
  timers.shift()?.run();
  await turn();
  assert.equal(requests.length, 2);
  requests[1]?.finish(new Response("frame"));
  assert.ok((await frame) instanceof Blob);
});

test("a server that is busy is asked again, a file that is not there is not", async () => {
  const load = createHatFrameLoader(new AbortController().signal);
  const missing = load("/missing");
  const busy = load("/busy");

  await turn();
  requests[0]?.finish(new Response(null, { status: 404 }));
  requests[1]?.finish(new Response(null, { status: 503 }));
  assert.equal(await missing, "gone");

  await turn();
  for (const { durationMs, run } of timers) if (durationMs < 1000) run();
  await turn();
  assert.deepEqual(requests.map(({ url }) => url), ["/missing", "/busy", "/busy"]);
  requests[2]?.finish(new Response("frame"));
  assert.ok((await busy) instanceof Blob);
});

test("a few downloads run at once and the others wait, so a slow line finishes some", async () => {
  const load = createHatFrameLoader(new AbortController().signal);

  for (let index = 0; index < 108; index += 1) void load(`/${index}`);
  await turn();
  assert.equal(requests.length, 24);

  requests[5]?.finish(new Response("frame"));
  await turn();
  assert.equal(requests.length, 25);
  assert.equal(requests[24]?.url, "/24");
});

test("closing the player stops every download and starts no other", async () => {
  const controller = new AbortController();
  const load = createHatFrameLoader(controller.signal);
  const frames = Array.from({ length: 30 }, (_, index) => load(`/${index}`));

  await turn();
  controller.abort();
  await turn();
  for (const { durationMs, run } of timers) if (durationMs < 1000) run();

  assert.deepEqual(await Promise.all(frames), frames.map(() => "lost"));
  assert.equal(requests.length, 24);
  assert.ok(requests.every(({ signal }) => signal.aborted));
});
