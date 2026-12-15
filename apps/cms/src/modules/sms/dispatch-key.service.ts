import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres";

import { postgresTransaction } from "@/shared/lib";

/**
 * Claims `key` on `req`'s transaction. True: first claim, the caller may enqueue its SMS.
 * False: the key exists, the SMS was queued before. `ON CONFLICT DO NOTHING` never raises, so
 * the transaction stays usable (a unique violation would abort a PostgreSQL transaction).
 */
export async function claimDispatchKey(req: PayloadRequest, key: string): Promise<boolean> {
  const result = await postgresTransaction(req).execute<{ id: number }>(
    sql`INSERT INTO "sms_dispatch_keys" ("key", "updated_at", "created_at") VALUES (${key}, now(), now()) ON CONFLICT ("key") DO NOTHING RETURNING "id"`,
  );

  return result.rows.length > 0;
}
