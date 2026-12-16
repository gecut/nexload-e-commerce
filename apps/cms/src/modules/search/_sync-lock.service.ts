import type { PayloadRequest } from "payload";

import { currentCmsLogger } from "@/shared/lib";

/** Fixed `pg_try_advisory_lock` key that keeps search sync runs from overlapping across every CMS process. */
const SYNC_LOCK_KEY = "7301110001";

/**
 * Holds the sync lock on its own pooled connection, or returns `null` when
 * another run holds it. A session lock lives on one connection, so the client
 * stays checked out until `release`. Destroying the client on a failed unlock
 * also drops the lock.
 */
export async function acquireSyncLock(req: PayloadRequest): Promise<null | (() => Promise<void>)> {
  const client = await req.payload.db.pool.connect();

  try {
    const { rows } = await client.query<{ locked: boolean }>("SELECT pg_try_advisory_lock($1::bigint) AS locked", [SYNC_LOCK_KEY]);

    if (rows[0]?.locked !== true) {
      client.release();

      return null;
    }
  } catch (error) {
    client.release(true);
    throw error;
  }

  return async () => {
    try {
      await client.query("SELECT pg_advisory_unlock($1::bigint)", [SYNC_LOCK_KEY]);
      client.release();
    } catch (error) {
      // Destroying the connection ends the session, which drops the lock too.
      client.release(true);
      currentCmsLogger("search").warn(
        { err: error, event: "search.sync.unlock_failed", outcome: "failure", },
        "Search sync lock release failed; connection destroyed",
      );
    }
  };
}
