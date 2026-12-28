import { sql } from "@payloadcms/db-postgres";

import type { SeedRuntime } from "../seed-helpers";

/**
 * Stores what is left in the outbox as delivered. After the stories these are the events of the search index, which a
 * demo shop builds as a whole (`docs/operations/meilisearch.md`), so nothing leaves this shop after the seed.
 */
export async function closeOutbox({ now, payload }: SeedRuntime): Promise<void> {
  await payload.db.drizzle.execute(sql`
    UPDATE outbox_events
    SET status = 'delivered', attempts = greatest(attempts, 1), claimed_at = NULL, claimed_by = NULL,
        delivered_at = ${now.toISOString()}, last_error = NULL, updated_at = ${now.toISOString()}
    WHERE status <> 'delivered'
  `);
}
