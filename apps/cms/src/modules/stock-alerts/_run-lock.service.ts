import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres";
import { createLocalReq, initTransaction, killTransaction } from "payload";

import { postgresTransaction } from "@/shared/lib";

/** Fixed advisory lock key of the job, the same in every CMS process. The search sync has 7301110001. */
const RUN_LOCK_KEY = "7301110002";

/**
 * Runs `work` unless another run of the job is at it; then it answers null. The limit per run and variant holds only
 * while runs do not overlap. The lock lives in a transaction of its own that writes nothing: ending it frees the lock,
 * and so does a process that dies.
 */
export async function withAlertRunLock<T>(req: PayloadRequest, work: () => Promise<T>): Promise<T | null> {
  const lockReq = await createLocalReq({}, req.payload);

  await initTransaction(lockReq);
  try {
    const { rows } = await postgresTransaction(lockReq).execute<{ locked: boolean }>(
      sql`SELECT pg_try_advisory_xact_lock(${RUN_LOCK_KEY}::bigint) AS locked`,
    );

    return rows[0]?.locked === true ? await work() : null;
  } finally {
    await killTransaction(lockReq);
  }
}
