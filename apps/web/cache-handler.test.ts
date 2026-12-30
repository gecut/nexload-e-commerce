import assert from "node:assert/strict";
import * as nodeFs from "node:fs";
import { mkdtempSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

import { tagsManifest } from "next/dist/server/lib/incremental-cache/tags-manifest.external.js";

type Entry = { lastModified: number; value: { html: string; status: number } } | null;

type Handler = {
  get: (key: string, context: object) => Promise<Entry>;
  revalidateTag: (tags: string[], durations?: { expire?: number }) => Promise<void>;
  set: (key: string, data: object, context: object) => Promise<void>;
};

const { default: PageCacheHandler } = await import("./cache-handler.mjs") as unknown as { default: new (context: object) => Handler };

const fileSystem = {
  existsSync: nodeFs.existsSync,
  mkdir: (directory: string) => nodeFs.promises.mkdir(directory, { recursive: true }),
  readFile: nodeFs.promises.readFile,
  readFileSync: nodeFs.readFileSync,
  stat: nodeFs.promises.stat,
  writeFile: nodeFs.promises.writeFile,
};
const directory = mkdtempSync(path.join(tmpdir(), "page-cache-"));
const handler = new PageCacheHandler({
  dev: false, flushToDisk: true, fs: fileSystem, maxMemoryCacheSize: 5_000_000, revalidatedTags: [], serverDistDir: directory,
});
const reading = { isFallback: false, isRoutePPREnabled: true, kind: "APP_PAGE" };
const page = (html: string, status = 200) => ({
  headers: { "x-next-cache-tags": "product-id:7" }, html, kind: "APP_PAGE", postponed: undefined, rscData: Buffer.from("rsc"), segmentData: undefined, status,
});
const storing = { cacheControl: { expire: 86_400, revalidate: 300 }, isFallback: false, isRoutePPREnabled: true };
const wait = (ms: number) => new Promise((resolve) => {
  setTimeout(resolve, ms);
});
const clearedAt = () => tagsManifest.get("product-id:7")?.stale ?? 0;

test("a missing address is not stored; a page that is gone now is", async () => {
  await handler.get("/missing", reading);
  await handler.set("/missing", page("not found", 404), storing);
  assert.equal(await handler.get("/missing", reading), null);
  assert.deepEqual(readdirSync(directory), []);

  await handler.set("/withdrawn", page("vase"), storing);
  await handler.set("/withdrawn", page("not found", 404), storing);
  assert.equal((await handler.get("/withdrawn", reading))?.value.status, 404);
});

test("a tag that is cleared during a render leaves the page old, in the memory and on the disk", async () => {
  await handler.get("/vase", reading);
  await wait(5);
  await handler.revalidateTag(["product-id:7"], { expire: 86_400 });
  await wait(5);
  await handler.set("/vase", page("in stock"), storing);
  const entry = await handler.get("/vase", reading);

  assert.ok(entry && entry.lastModified < clearedAt());
  const meta = JSON.parse(nodeFs.readFileSync(path.join(directory, "app/vase.meta"), "utf8")) as { routeCacheLastModified: number };

  assert.equal(meta.routeCacheLastModified, entry.lastModified);
});

test("the render after it is fresh, and a visit of a fresh page starts no render", async () => {
  await handler.get("/vase", reading);
  await wait(5);
  await handler.set("/vase", page("sold out"), storing);
  const entry = await handler.get("/vase", reading);

  assert.ok(entry && entry.lastModified > clearedAt());
  await wait(5);
  await handler.revalidateTag(["other"], { expire: 86_400 });
  await handler.set("/vase", page("sold out"), storing);
  assert.ok(((await handler.get("/vase", reading))?.lastModified ?? 0) > clearedAt());
});

test("the old page that is stored again after a failed render is still old", async () => {
  await wait(5);
  await handler.revalidateTag(["product-id:7"], { expire: 86_400 });
  const old = await handler.get("/vase", reading);

  assert.ok(old);
  await wait(5);
  // What Next.js does when the render throws: the same value with a short lifetime.
  await handler.set("/vase", old.value, { ...storing, cacheControl: { expire: 86_400, revalidate: 30 } });
  const kept = await handler.get("/vase", reading);

  assert.ok(kept && kept.lastModified < clearedAt());
});

test("a small buffer has its own memory, so a cached \"not found\" keeps no block of 64 KB alive", () => {
  assert.equal(Buffer.poolSize, 0);
});
