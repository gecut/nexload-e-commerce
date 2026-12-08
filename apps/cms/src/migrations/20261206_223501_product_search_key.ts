import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'
import { toSearchIndexText } from '@nexload-sdk/persian/text'

const BATCH_SIZE = 200

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "search_key" varchar;
  CREATE INDEX IF NOT EXISTS "products_search_key_idx" ON "products" USING btree ("search_key");`)

  // Backfill: store toSearchIndexText(title) for every existing product, in bounded batches keyed by id.
  let lastId = 0
  for (;;) {
    const result = await db.execute(sql`
      SELECT "id", "title" FROM "products" WHERE "id" > ${lastId} ORDER BY "id" ASC LIMIT ${BATCH_SIZE}`)
    const rows = result.rows as Array<{ id: number | string; title: unknown }>
    if (rows.length === 0) break

    for (const row of rows) {
      const key = typeof row.title === 'string' ? toSearchIndexText(row.title) : ''
      await db.execute(sql`UPDATE "products" SET "search_key" = ${key} WHERE "id" = ${row.id}`)
    }
    lastId = Number(rows[rows.length - 1]!.id)
  }
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX IF EXISTS "products_search_key_idx";
  ALTER TABLE "products" DROP COLUMN IF EXISTS "search_key";`)
}
