import "server-only";

import { logWebWarn } from "@/shared/lib/server";

import { changedAddresses } from "./_addresses.util";
import { pause, visitUntilFresh } from "./_page-visit.service.server";

/** One save in the panel sends several messages, for example one per variant. */
const collectMs = 1_000;
/** An import of a thousand products must not keep the only CPU busy: what does not fit is renewed by its next visitor. */
const longestQueue = 40;

const waiting = new Set<string>();
let isRunning = false;

async function visitWaiting(): Promise<void> {
  const startedAt = performance.now();
  const failed: string[] = [];

  await pause(collectMs);
  for (const address of waiting) {
    waiting.delete(address);
    if (!await visitUntilFresh(address).catch(() => false)) failed.push(address);
  }
  if (failed.length === 0) return;
  logWebWarn(
    { component: "warm-up", durationMs: Math.round(performance.now() - startedAt), event: "web.changed_pages.failed", pages: failed.length },
    new Error("A changed page did not become fresh"),
    "Changed pages keep their old version until they are asked for again",
  );
}

/**
 * Renews the pages that a message of the CMS changed. A cleared page is still sent once in its old version; this visit takes
 * that one, so the next customer already sees the new price.
 */
export function renewChangedPages(tags: readonly string[]): void {
  for (const address of changedAddresses(tags)) if (waiting.size < longestQueue) waiting.add(address);
  if (isRunning || waiting.size === 0) return;
  isRunning = true;
  void visitWaiting().finally(() => {
    isRunning = false;
  });
}
