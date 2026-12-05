import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_notifications_route_key" AS ENUM('order-detail');
  CREATE TYPE "public"."enum_notification_deliveries_template_key" AS ENUM('otp', 'order-placed', 'payment-confirmed', 'order-processing', 'order-shipped', 'order-delivered', 'order-cancelled', 'order-expired', 'payment-not-accepted', 'refund-issued', 'admin-new-order', 'admin-order-cancelled', 'admin-refund-required', 'admin-low-stock', 'admin-sms-failing', 'admin-new-inquiry');
  ALTER TYPE "public"."enum_notification_deliveries_status" ADD VALUE 'uncertain';
  ALTER TYPE "public"."enum_notifications_type" RENAME VALUE 'payment-late-confirmed' TO 'payment-not-accepted';
  ALTER TYPE "public"."enum_notifications_type" ADD VALUE 'refund-issued';
  ALTER TABLE "notification_deliveries" ALTER COLUMN "notification_id" DROP NOT NULL;
  ALTER TABLE "notification_deliveries" ALTER COLUMN "provider" SET DEFAULT 'kavenegar';
  ALTER TABLE "notifications" ADD COLUMN "route_key" "enum_notifications_route_key";
  ALTER TABLE "notification_deliveries" ADD COLUMN "template_key" "enum_notification_deliveries_template_key";
  ALTER TABLE "notification_deliveries" ADD COLUMN "tokens" jsonb DEFAULT '{}'::jsonb;
  ALTER TABLE "notification_deliveries" ADD COLUMN "provider_status" varchar;
  CREATE INDEX "notification_deliveries_template_key_idx" ON "notification_deliveries" USING btree ("template_key");`)
}

// PostgreSQL cannot drop an enum value: the down migration keeps 'refund-issued' and 'uncertain'.
export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_notifications_type" RENAME VALUE 'payment-not-accepted' TO 'payment-late-confirmed';
  DROP INDEX "notification_deliveries_template_key_idx";
  ALTER TABLE "notification_deliveries" ALTER COLUMN "notification_id" SET NOT NULL;
  ALTER TABLE "notification_deliveries" ALTER COLUMN "provider" DROP DEFAULT;
  ALTER TABLE "notifications" DROP COLUMN "route_key";
  ALTER TABLE "notification_deliveries" DROP COLUMN "template_key";
  ALTER TABLE "notification_deliveries" DROP COLUMN "tokens";
  ALTER TABLE "notification_deliveries" DROP COLUMN "provider_status";
  DROP TYPE "public"."enum_notifications_route_key";
  DROP TYPE "public"."enum_notification_deliveries_template_key";`)
}
