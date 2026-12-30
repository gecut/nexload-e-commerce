import "server-only";

import { knownListings, logWebWarn, productSlugOf } from "@/shared/lib/server";

import { changedAddresses } from "./_addresses.util";
import { pause, visitAll } from "./_page-visit.service.server";

/** One save in the panel sends several messages, for example one per variant. */
const collectMs = 1_000;
/** An import of a thousand products must not keep the only CPU busy: what does not fit is renewed by its next visitor. */
const longestQueue = 40;

const waiting = new Set<string>();
let isRunning = false;

function nextWaiting(): string | undefined {
  const [address] = waiting;

  if (address !== undefined) waiting.delete(address);

  return address;
}

async function visitWaiting(): Promise<void> {
  const startedAt = performance.now();

  await pause(collectMs);
  const failures = await visitAll(nextWaiting, 1);

  if (failures.count === 0) return;
  logWebWarn(
    {
      addresses: failures.addresses,
      component: "warm-up",
      durationMs: Math.round(performance.now() - startedAt),
      event: "web.changed_pages.failed",
      failed: failures.count,
    },
    failures.error,
    "Changed pages keep their old version until they are asked for again",
  );
}

/**
 * Renews the pages that a message of the CMS changed. A cleared page is still sent once in its old version; this visit takes
 * that one, so the next customer already sees the new price.
 */
export function renewChangedPages(tags: readonly string[]): void {
  for (const address of changedAddresses(tags, { knownListings, productSlugOf })) if (waiting.size < longestQueue) waiting.add(address);
  if (isRunning || waiting.size === 0) return;
  isRunning = true;
  void visitWaiting().finally(() => {
    isRunning = false;
  });
}
