import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Removes the outbox cache invalidation path. The `deliverOutbox` job task no longer exists, so
// its job rows are deleted before the task slug enums are rewritten without that value (the cast
// would fail on a leftover row), and the undeliverable `cache.invalidate` outbox rows are deleted.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  DELETE FROM "payload_jobs_log" WHERE "task_slug" = 'deliverOutbox';
  DELETE FROM "payload_jobs" WHERE "task_slug" = 'deliverOutbox';
  DELETE FROM "outbox_events" WHERE "type" = 'cache.invalidate';
  ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DROP TYPE "public"."enum_payload_jobs_log_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_log_task_slug" AS ENUM('inline', 'expirePendingOrders', 'projectNotifications', 'deliverNotificationsSms', 'schedulePublish');
  ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_log_task_slug" USING "task_slug"::"public"."enum_payload_jobs_log_task_slug";
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DROP TYPE "public"."enum_payload_jobs_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_task_slug" AS ENUM('inline', 'expirePendingOrders', 'projectNotifications', 'deliverNotificationsSms', 'schedulePublish');
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_task_slug" USING "task_slug"::"public"."enum_payload_jobs_task_slug";`)
}

// Restores the enum values only. The deleted job rows and outbox rows are not restored.
export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TYPE "public"."enum_payload_jobs_log_task_slug" ADD VALUE 'deliverOutbox' BEFORE 'projectNotifications';
  ALTER TYPE "public"."enum_payload_jobs_task_slug" ADD VALUE 'deliverOutbox' BEFORE 'projectNotifications';`)
}
