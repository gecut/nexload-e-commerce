import FileSystemCacheModule from "next/dist/server/lib/incremental-cache/file-system-cache.js";

const FileSystemCache = FileSystemCacheModule.default ?? FileSystemCacheModule;

/**
 * The page cache of Next.js without the pages that do not exist. Every address of a stored route gets a file of its own,
 * about 300 KB, and nothing removes it: a scanner that tries ten thousand addresses would fill the disk of the container
 * and push the real pages out of the memory. A missing address is rendered again each time instead.
 *
 * A page that was there and is gone now (a product that staff withdrew) is stored as missing, or its old version would
 * stand for ever.
 */
export default class PageCacheHandler extends FileSystemCache {
  async set(key, data, context) {
    if (data?.kind === "APP_PAGE" && data.status === 404) {
      const stored = await this.get(key, { isFallback: false, isRoutePPREnabled: true, kind: "APP_PAGE" });

      if (stored === null) return;
    }
    await super.set(key, data, context);
  }
}
