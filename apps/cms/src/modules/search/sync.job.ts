import type { PayloadRequest, TaskConfig } from "payload";

import { randomUUID } from "node:crypto";

import { CACHE_TAGS } from "@repo/contracts/cache-tags";

import type { Revalidator } from "@nexload-sdk/payload-revalidate";

import { revalidator } from "@/modules/integration";
import { currentCmsLogger, withCmsJob } from "@/shared/lib";

import type { ProductSearchDocument } from "./product-document.mapper";
import type { ProductIndexPort } from "./product-index.types";

import { allPublishedProductDocuments } from "./_product-document.service";
import { IDLE_SEARCH_SYNC, SEARCH_SYNC_JOB, type SearchSyncResult, syncSearchBatch } from "./_sync-batch.service";
import { acquireSyncLock } from "./_sync-lock.service";
import { productIndex } from "./product-index.service";

const CLAIM_LIMIT = 200;
/** One run stops claiming new batches after this long, well inside the 10 s schedule. */
const SYNC_TIME_BUDGET_MS = 8_000;

export type { SearchSyncResult } from "./_sync-batch.service";

type SearchSyncTaskContract = {
  input: Record<string, never>;
  output: SearchSyncResult;
};

/** Tests shrink the claim limit to cover several batches in one run. */
export type SearchSyncOptions = { claimLimit?: number; timeBudgetMs?: number };

/**
 * Set for the rest of the process once settings still drift right after a
 * drift rebuild. Rebuild events still rebuild.
 */
let driftRebuildsDisabled = false;

/** Set while the index cannot be reached, so an outage warns once; cleared by the next answer. */
let indexUnavailable = false;

/** Counts the documents a rebuild streams into the index. */
async function* counted(
  batches: AsyncIterable<ProductSearchDocument[]>,
  onBatch: (size: number) => void,
): AsyncIterable<ProductSearchDocument[]> {
  for await (const batch of batches) {
    onBatch(batch.length);
    yield batch;
  }
}

/**
 * Probes the index with the settings check. Returns `null` while it cannot be
 * reached: one warning per outage, one info line once it answers again.
 */
async function probeSettingsDrift(index: ProductIndexPort): Promise<boolean | null> {
  try {
    const drifted = await index.settingsDrifted();

    if (indexUnavailable) {
      indexUnavailable = false;
      currentCmsLogger("search").info(
        { event: "search.sync.index_recovered", outcome: "success", },
        "Search index is reachable again; sync resumes",
      );
    }

    return drifted;
  } catch (error) {
    if (!indexUnavailable) {
      indexUnavailable = true;
      currentCmsLogger("search").warn(
        { err: error, event: "search.sync.index_unavailable", outcome: "failure", },
        "Search index is unreachable; sync waits and events stay pending",
      );
    }

    return null;
  }
}

async function syncUnderLock(
  req: PayloadRequest,
  index: ProductIndexPort,
  workerId: string,
  revalidate: Pick<Revalidator, "send">,
  options: Required<SearchSyncOptions>,
): Promise<SearchSyncResult> {
  const result = { ...IDLE_SEARCH_SYNC, };
  const startedAt = Date.now();
  const rebuild = async (): Promise<number> => {
    let documents = 0;

    await index.replaceAll(counted(allPublishedProductDocuments(req), (size) => {
      documents += size;
    }));

    return documents;
  };

  // The probe runs every time, so an outage is noticed before any event is claimed.
  const drifted = await probeSettingsDrift(index);

  if (drifted === null) return result;
  // A drift rebuild runs before the claim: events written meanwhile stay pending and apply after the swap.
  if (drifted && !driftRebuildsDisabled) {
    result.synced = await rebuild();
    result.rebuilt = true;
    if (await index.settingsDrifted()) {
      // A rebuild applies the settings; drift that survives it would rebuild on every run.
      driftRebuildsDisabled = true;
      currentCmsLogger("search").warn(
        { event: "search.sync.settings_drift_persistent", outcome: "failure", },
        "Search index settings still differ after a rebuild; drift rebuilds stop until restart",
      );
    }
  }

  // Drains the backlog under the one lock: a full batch claims again until the budget is spent.
  for (;;) {
    const batch = await syncSearchBatch(req, index, workerId, options.claimLimit, rebuild);

    result.synced += batch.result.synced;
    result.removed += batch.result.removed;
    result.failed += batch.result.failed;
    result.rebuilt ||= batch.result.rebuilt;
    // A failed batch stops the run: the next batch would hit the same failing index.
    if (!batch.written || batch.claimed < options.claimLimit || Date.now() - startedAt >= options.timeBudgetMs) break;
  }

  if (result.synced + result.removed > 0 || result.rebuilt) {
    // After the delivery commit: the index already holds the new state, so a failed send never fails the batch.
    try {
      await revalidate.send({ tags: [CACHE_TAGS.catalog, CACHE_TAGS.products], });
    } catch (error) {
      currentCmsLogger("search").warn(
        { err: error, event: "search.sync.revalidate_failed", outcome: "failure", },
        "Search sync could not revalidate the storefront catalog",
      );
    }
  }

  return result;
}

/**
 * One sync pass: a settings probe (an unreachable index returns an idle
 * result without claiming), an optional drift rebuild, then claimed batches of
 * search outbox events written to `index` and marked delivered until fewer
 * than the claim limit are due or the time budget is spent, then one
 * storefront revalidation. Runs never overlap: a run that finds the lock held
 * returns an idle result without claiming. A failed index write fails every
 * claimed event of its batch and ends the run; the writes are idempotent, so
 * the batch retries. An event that fails for the last time enqueues one
 * catalog rebuild.
 */
export async function runSearchSync(
  req: PayloadRequest,
  index: ProductIndexPort,
  workerId: string,
  revalidate: Pick<Revalidator, "send">,
  options: SearchSyncOptions = {},
): Promise<SearchSyncResult> {
  const release = await acquireSyncLock(req);

  if (release === null) return { ...IDLE_SEARCH_SYNC, };

  try {
    return await syncUnderLock(req, index, workerId, revalidate, {
      claimLimit: options.claimLimit ?? CLAIM_LIMIT,
      timeBudgetMs: options.timeBudgetMs ?? SYNC_TIME_BUDGET_MS,
    });
  } finally {
    await release();
  }
}

export const searchSyncJob: TaskConfig<SearchSyncTaskContract> = {
  slug: SEARCH_SYNC_JOB,
  schedule: [{ cron: "*/10 * * * * *", queue: "search", }],
  handler: async ({ req, }) => withCmsJob(req, SEARCH_SYNC_JOB, async () => {
    const index = productIndex();

    if (index === null) return { output: { ...IDLE_SEARCH_SYNC, }, };

    return { output: await runSearchSync(req, index, randomUUID(), revalidator), };
  }),
  inputSchema: [],
  outputSchema: [
    { name: "synced", type: "number", required: true, },
    { name: "removed", type: "number", required: true, },
    { name: "rebuilt", type: "checkbox", required: true, },
    { name: "failed", type: "number", required: true, }
  ],
};
