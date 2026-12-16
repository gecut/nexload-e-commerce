import type { SearchOutboxEvent } from "@repo/contracts/cms";
import type { PayloadRequest } from "payload";

import { searchOutboxEventSchema } from "@repo/contracts/cms";
import { commitTransaction, initTransaction, killTransaction } from "payload";

import { claimOutboxEvents, markOutboxDelivered, markOutboxFailed } from "@/modules/integration";
import { logCmsJobItemError } from "@/shared/lib";

import type { ProductIndexPort } from "./product-index.types";

import { loadProductSearchDocuments } from "./_product-document.service";
import { enqueueRecoveryCatalogRebuild } from "./enqueue.service";
import { planSearchSync } from "./sync-plan.util";

export const SEARCH_SYNC_JOB = "syncSearchIndex";
const MAX_SYNC_ATTEMPTS = 10;
const SYNC_CLAIM_TIMEOUT_MS = 600_000;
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

export const IDLE_SEARCH_SYNC: SearchSyncResult = { failed: 0, rebuilt: false, removed: 0, synced: 0, };

type ClaimedEvent = { attempts: number; event: SearchOutboxEvent | null; id: number };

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

/** Fails every claimed row; returns how many were marked and how many of those reached their last attempt. */
async function failClaimed(
  req: PayloadRequest,
  claimed: readonly { attempts: number; id: number }[],
  workerId: string,
  errorCode: string,
  error: unknown,
  terminal = false,
): Promise<{ exhausted: number; failed: number }> {
  let failed = 0;
  let exhausted = 0;

  for (const { attempts, id } of claimed) {
    logCmsJobItemError(SEARCH_SYNC_JOB, id, error, "CMS search sync item failed");
    const marked = await markOutboxFailed(req, id, {
      attempts: terminal ? MAX_SYNC_ATTEMPTS : attempts,
      errorCode,
      maxAttempts: MAX_SYNC_ATTEMPTS,
      workerId,
    });

    if (marked) failed += 1;
    if (marked && (terminal || attempts >= MAX_SYNC_ATTEMPTS)) exhausted += 1;
  }

  return { exhausted, failed, };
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

/** Claims, writes and delivers one batch. `written` is false when the index write or the delivery failed. */
export async function syncSearchBatch(
  req: PayloadRequest,
  index: ProductIndexPort,
  workerId: string,
  claimLimit: number,
  rebuild: () => Promise<number>,
): Promise<{ claimed: number; result: SearchSyncResult; written: boolean }> {
  const result = { ...IDLE_SEARCH_SYNC, };
  const ids = await claimOutboxEvents(req, {
    claimTimeoutMs: SYNC_CLAIM_TIMEOUT_MS,
    limit: claimLimit,
    maxAttempts: MAX_SYNC_ATTEMPTS,
    types: SEARCH_EVENT_TYPES,
    workerId,
  });
  let claimed: ClaimedEvent[] = ids.map((id) => ({ attempts: 1, event: null, id, }));

  if (ids.length === 0) return { claimed: 0, result, written: true, };
  try {
    claimed = await loadClaimedEvents(req, ids);
    const invalid = claimed.filter((item) => item.event === null);

    if (invalid.length > 0) {
      // A row that never parses would fail every retry of the whole batch; it fails alone, for good.
      result.failed += (await failClaimed(req, invalid, workerId, EVENT_INVALID, new Error(EVENT_INVALID), true)).failed;
      claimed = claimed.filter((item) => item.event !== null);
    }
    const batch = await writeBatch(req, index, claimed, rebuild);

    await markAllDelivered(req, claimed.map((item) => item.id), workerId);
    result.synced += batch.synced;
    result.removed += batch.removed;
    result.rebuilt ||= batch.rebuilt;
  } catch (error) {
    const { exhausted, failed } = await failClaimed(req, claimed, workerId, SYNC_FAILED, error);

    result.failed += failed;
    // An event that will never retry leaves its product stale; a rebuild restores the whole index.
    if (exhausted > 0) await enqueueRecoveryCatalogRebuild(req, MAX_SYNC_ATTEMPTS);

    return { claimed: ids.length, result, written: false, };
  }

  return { claimed: ids.length, result, written: true, };
}
