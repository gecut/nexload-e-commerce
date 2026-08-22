import { sql } from '@payloadcms/db-postgres'

import type { MigrateUpArgs } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "orders" ADD COLUMN "stock_released_at" timestamp(3) with time zone;
  CREATE INDEX "orders_stock_released_at_idx" ON "orders" USING btree ("stock_released_at");`)
}

export async function down(): Promise<void> {
  throw new Error('No destructive down migration is provided for commerce hardening.')
}
