import { Buffer } from "node:buffer";
import { readFile, writeFile } from "node:fs/promises";
import { performance } from "node:perf_hooks";

import FileSystemCacheModule from "next/dist/server/lib/incremental-cache/file-system-cache.js";
import { areTagsStale } from "next/dist/server/lib/incremental-cache/tags-manifest.external.js";

const FileSystemCache = FileSystemCacheModule.default ?? FileSystemCacheModule;

const TAGS_HEADER = "x-next-cache-tags";
/** Longer than any render takes. An older note belongs to a render that failed or whose result was not stored. */
const RENDER_LIMIT_MS = 60_000;
const NOTES_LIMIT = 1_000;

// Node cuts small buffers out of shared blocks of 64 KB, and one small buffer keeps its whole block alive. Next.js counts only
// the small one against its limit of 50 MB for `"use cache"`, so a scanner with thousands of unknown addresses would fill the
// container with "not found" answers of a few bytes.
Buffer.poolSize = 0;

/** When the render that is under way for a page started. `get` of a missing or old page is what starts one. */
const renderStarts = new Map();

const now = () => Math.floor(performance.timeOrigin + performance.now());
const tagsOf = (page) => String(page?.headers?.[TAGS_HEADER] ?? "").split(",").filter(Boolean);

function needsRender(entry, at) {
  if (entry === null) return true;
  const revalidate = entry.cacheControl?.revalidate;

  return (typeof revalidate === "number" && entry.lastModified + revalidate * 1_000 < at)
    || areTagsStale(tagsOf(entry.value), entry.lastModified);
}

function noteStart(key, at) {
  if (at - (renderStarts.get(key) ?? 0) < RENDER_LIMIT_MS) return;
  renderStarts.delete(key);
  renderStarts.set(key, at);
  // Addresses that nobody stores, such as missing ones, would pile up.
  if (renderStarts.size > NOTES_LIMIT) renderStarts.delete(renderStarts.keys().next().value);
}

/**
 * The page cache of Next.js with two repairs.
 *
 * It keeps missing addresses out. Every address of a stored route gets a file of its own, about 300 KB, and nothing removes
 * it: a scanner that tries ten thousand addresses would fill the disk of the container and push the real pages out of the
 * memory. A missing address is rendered again each time instead. Only a page that was there and is gone now (a product that
 * staff withdrew) is stored as missing, or its old version would stand for ever.
 *
 * It notices a change that arrives during a render. Next.js dates a page when its render ends, so a tag that was cleared
 * after the page read its data and before it was stored would count as older than the page, and the old content as fresh. The
 * same goes for the old page that it stores again after a render that failed.
 */
export default class PageCacheHandler extends FileSystemCache {
  async get(key, context) {
    const at = now();
    const entry = await super.get(key, context);

    if (context.kind === "APP_PAGE" && needsRender(entry, at)) noteStart(key, at);

    return entry;
  }

  async set(key, data, context) {
    if (data?.kind !== "APP_PAGE") {
      await super.set(key, data, context);

      return;
    }
    const before = FileSystemCache.memoryCache?.get(key);
    // A render that failed hands the old page in again. It stays as old as it was, so the next visit tries again.
    const startedAt = before?.value === data ? before.lastModified : renderStarts.get(key);

    renderStarts.delete(key);
    if (data.status === 404 && await super.get(key, { isFallback: false, isRoutePPREnabled: true, kind: "APP_PAGE" }) === null) return;
    const written = super.set(key, data, context);
    const isOutdated = startedAt !== undefined && areTagsStale(tagsOf(data), startedAt);
    const kept = isOutdated ? FileSystemCache.memoryCache?.get(key) : undefined;

    // The memory holds the page already, so no request sees it as fresh while the files are written.
    if (kept) kept.lastModified = startedAt;
    await written;
    if (!isOutdated || !this.flushToDisk) return;
    const file = this.getFilePath(`${key}.meta`, "APP_PAGE");

    await writeFile(file, JSON.stringify({ ...JSON.parse(await readFile(file, "utf8")), routeCacheLastModified: startedAt }));
  }
}
