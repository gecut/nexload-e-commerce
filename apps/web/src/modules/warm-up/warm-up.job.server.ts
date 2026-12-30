import "server-only";
import { CACHE_TAGS } from "@repo/contracts/cache-tags";

import { logWebWarn, webEnv, webLogger } from "@/shared/lib/server";
import { createRevalidator } from "@nexload-sdk/payload-revalidate";

import { firstAddresses } from "./_addresses.util";
import { pause, requestOwnPage, visitUntilFresh } from "./_page-visit.service.server";

const firstPauseMs = 1_000;
const longestPauseMs = 30_000;
/** The container has one CPU, and visitors come first. */
const parallelVisits = 2;

/** The sitemap needs the CMS for each of its lists, so an answer says that the CMS is there and has the content. */
async function readSitemap(): Promise<string> {
  const response = await requestOwnPage("/sitemap.xml");

  if (!response.ok) throw new Error(`The sitemap answered ${response.status}`);

  return response.text();
}

async function waitForContent(): Promise<string> {
  const startedAt = performance.now();
  let isReported = false;

  for (let pauseMs = firstPauseMs; ; pauseMs = Math.min(pauseMs * 2, longestPauseMs)) {
    try {
      return await readSitemap();
    } catch (error) {
      if (!isReported && pauseMs >= longestPauseMs) {
        isReported = true;
        logWebWarn(
          { component: "warm-up", durationMs: Math.round(performance.now() - startedAt), event: "web.warm_up.delayed" },
          error,
          "The CMS does not answer; the storefront keeps its stored pages and tries again",
        );
      }
      await pause(pauseMs);
    }
  }
}

async function visitAll(addresses: readonly string[]): Promise<number> {
  const waiting = [...addresses];
  let failed = 0;

  await Promise.all(Array.from({ length: parallelVisits }, async () => {
    for (let address = waiting.shift(); address !== undefined; address = waiting.shift()) {
      if (!await visitUntilFresh(address).catch(() => false)) failed += 1;
    }
  }));

  return failed;
}

/**
 * Fills the pages of a new container with real content. The image was built without a CMS, so its pages carry a neutral
 * menu and an empty home page. After a restart it renews what changed meanwhile: cleared tags live only in the memory.
 */
async function warmUp(): Promise<void> {
  const addresses = firstAddresses(await waitForContent());
  const startedAt = performance.now();

  // Only now, with a CMS that answers: marked earlier, good pages would be rendered again without content.
  await createRevalidator({ secret: webEnv.revalidationSecret, url: webEnv.ownOrigin }).send({ tags: [CACHE_TAGS.storefront] });
  const failed = await visitAll(addresses);

  webLogger("warm-up").info(
    {
      durationMs: Math.round(performance.now() - startedAt),
      event: "web.warm_up.completed",
      failed,
      outcome: failed === 0 ? "success" : "failure",
      pages: addresses.length,
    },
    "The storefront pages are filled with the content of the CMS",
  );
}

/** Starts the warm-up beside the server. It never delays the start or the health check, whatever the CMS does. */
export function startWarmUp(): void {
  if (!webEnv.warmUp) return;
  const startedAt = performance.now();

  warmUp().catch((error: unknown) => {
    logWebWarn(
      { component: "warm-up", durationMs: Math.round(performance.now() - startedAt), event: "web.warm_up.failed" },
      error,
      "The warm-up stopped; each page is filled by its first visitor",
    );
  });
}
