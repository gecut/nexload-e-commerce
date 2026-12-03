import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Schema drift from the Payload 3.86.0 -> 3.94.2 upgrade: the auth base fields now include
// `resetPasswordRequestedAt`, which the `staff` auth collection inherits. The schema snapshot for
// this change is stored with the next migration (20261203_235755_remove_cache_invalidate_events).
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "staff" ADD COLUMN "reset_password_requested_at" timestamp(3) with time zone;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "staff" DROP COLUMN "reset_password_requested_at";`)
}
