import type { SearchOutboxEvent } from "@repo/contracts/cms";
import type { PayloadRequest, TaskConfig } from "payload";

import { randomUUID } from "node:crypto";

import { CACHE_TAGS } from "@repo/contracts/cache-tags";
import { searchOutboxEventSchema } from "@repo/contracts/cms";
import { commitTransaction, initTransaction, killTransaction } from "payload";

import type { Revalidator } from "@nexload-sdk/payload-revalidate";

import { claimOutboxEvents, markOutboxDelivered, markOutboxFailed, revalidator } from "@/modules/integration";
import { currentCmsLogger, logCmsJobItemError, withCmsJob } from "@/shared/lib";

import type { ProductSearchDocument } from "./product-document.mapper";
import type { ProductIndexPort } from "./product-index.types";

import { allPublishedProductDocuments, loadProductSearchDocuments } from "./_product-document.service";
import { acquireSyncLock } from "./_sync-lock.service";
import { productIndex } from "./product-index.service";
import { planSearchSync } from "./sync-plan.util";

const JOB = "syncSearchIndex";
const MAX_SYNC_ATTEMPTS = 10;
const SYNC_CLAIM_TIMEOUT_MS = 600_000;
const CLAIM_LIMIT = 200;
const SYNC_FAILED = "SEARCH_SYNC_FAILED";
const EVENT_INVALID = "SEARCH_EVENT_INVALID";

const SEARCH_EVENT_TYPES = searchOutboxEventSchema.options.map(
  (option) => option.shape.type.value
) satisfies SearchOutboxEvent["type"][];

export type SearchSyncResult = {
  synced: number;
  removed: number;
  rebuilt: boolean;
  failed: number;
};

type SearchSyncTaskContract = {
  input: Record<string, never>;
  output: SearchSyncResult;
};

type ClaimedEvent = { attempts: number; event: SearchOutboxEvent | null; id: number };

/**
 * Set for the rest of the process once settings still drift right after a
 * drift rebuild. Rebuild events still rebuild.
 */
let driftRebuildsDisabled = false;

const IDLE: SearchSyncResult = { failed: 0, rebuilt: false, removed: 0, synced: 0, };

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

async function loadClaimedEvents(req: PayloadRequest, ids: number[]): Promise<ClaimedEvent[]> {
  const { docs } = await req.payload.find({
    collection: "outbox-events",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    req,
    where: { id: { in: ids, }, },
  });

  return docs.map((doc) => {
    const parsed = searchOutboxEventSchema.safeParse({ payload: doc.payload, type: doc.type, });

    return { attempts: doc.attempts ?? 1, event: parsed.success ? parsed.data : null, id: doc.id, };
  });
}

async function markAllDelivered(req: PayloadRequest, ids: number[], workerId: string): Promise<void> {
  const started = await initTransaction(req);

  try {
    // A row that is no longer this worker's was reclaimed after a timeout; its new owner delivers it.
    for (const id of ids) await markOutboxDelivered(req, id, workerId);
    if (started) await commitTransaction(req);
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
}

async function failClaimed(
  req: PayloadRequest,
  claimed: readonly { attempts: number; id: number }[],
  workerId: string,
  errorCode: string,
  error: unknown,
  terminal = false,
): Promise<number> {
  let failed = 0;

  for (const { attempts, id } of claimed) {
    logCmsJobItemError(JOB, id, error, "CMS search sync item failed");
    const marked = await markOutboxFailed(req, id, {
      attempts: terminal ? MAX_SYNC_ATTEMPTS : attempts,
      errorCode,
      maxAttempts: MAX_SYNC_ATTEMPTS,
      workerId,
    });

    if (marked) failed += 1;
  }

  return failed;
}

/** Applies the plan of a parsed batch to `index`: one rebuild, or one upsert and one removal. */
async function writeBatch(
  req: PayloadRequest,
  index: ProductIndexPort,
  claimed: readonly ClaimedEvent[],
  rebuild: () => Promise<number>,
): Promise<Omit<SearchSyncResult, "failed">> {
  const plan = planSearchSync(claimed.flatMap((item) => (item.event === null ? [] : [item.event])));

  // Claimed first: product events of this batch are covered, the rebuild reads every published product now.
  if (plan.rebuild) return { rebuilt: true, removed: 0, synced: await rebuild(), };
  const { removals, upserts } = await loadProductSearchDocuments(req, plan.productIds);

  if (upserts.length > 0) await index.upsert(upserts);
  if (removals.length > 0) await index.remove(removals);

  return { rebuilt: false, removed: removals.length, synced: upserts.length, };
}

async function syncUnderLock(
  req: PayloadRequest,
  index: ProductIndexPort,
  workerId: string,
  revalidate: Pick<Revalidator, "send">,
): Promise<SearchSyncResult> {
  const result = { ...IDLE, };
  const rebuild = async (): Promise<number> => {
    let documents = 0;

    await index.replaceAll(counted(allPublishedProductDocuments(req), (size) => {
      documents += size;
    }));

    return documents;
  };

  // A drift rebuild runs before the claim: events written meanwhile stay pending and apply after the swap.
  if (!driftRebuildsDisabled && await index.settingsDrifted()) {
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

  const ids = await claimOutboxEvents(req, {
    claimTimeoutMs: SYNC_CLAIM_TIMEOUT_MS,
    limit: CLAIM_LIMIT,
    maxAttempts: MAX_SYNC_ATTEMPTS,
    types: SEARCH_EVENT_TYPES,
    workerId,
  });
  let claimed: ClaimedEvent[] = ids.map((id) => ({ attempts: 1, event: null, id, }));

  if (ids.length > 0) {
    try {
      claimed = await loadClaimedEvents(req, ids);
      const invalid = claimed.filter((item) => item.event === null);

      if (invalid.length > 0) {
        // A row that never parses would fail every retry of the whole batch; it fails alone, for good.
        result.failed += await failClaimed(req, invalid, workerId, EVENT_INVALID, new Error(EVENT_INVALID), true);
        claimed = claimed.filter((item) => item.event !== null);
      }
      const batch = await writeBatch(req, index, claimed, rebuild);

      await markAllDelivered(req, claimed.map((item) => item.id), workerId);
      result.synced += batch.synced;
      result.removed += batch.removed;
      result.rebuilt ||= batch.rebuilt;
    } catch (error) {
      result.failed += await failClaimed(req, claimed, workerId, SYNC_FAILED, error);
    }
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
 * One sync pass: an optional settings-drift rebuild, then one claimed batch of
 * search outbox events written to `index` and marked delivered, then one
 * storefront revalidation. Runs never overlap: a run that finds the lock held
 * returns an idle result without claiming. A failed index write fails every
 * claimed event; the writes are idempotent, so the whole batch retries.
 */
export async function runSearchSync(
  req: PayloadRequest,
  index: ProductIndexPort,
  workerId: string,
  revalidate: Pick<Revalidator, "send">,
): Promise<SearchSyncResult> {
  const release = await acquireSyncLock(req);

  if (release === null) return { ...IDLE, };

  try {
    return await syncUnderLock(req, index, workerId, revalidate);
  } finally {
    await release();
  }
}

export const searchSyncJob: TaskConfig<SearchSyncTaskContract> = {
  slug: JOB,
  schedule: [{ cron: "*/10 * * * * *", queue: "search", }],
  handler: async ({ req, }) => withCmsJob(req, JOB, async () => {
    const index = productIndex();

    if (index === null) return { output: { ...IDLE, }, };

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
