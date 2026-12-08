import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_notifications_type" ADD VALUE 'custom-order-deposit-paid';
  ALTER TYPE "public"."enum_notifications_type" ADD VALUE 'custom-order-balance-ready';
  ALTER TYPE "public"."enum_notifications_type" ADD VALUE 'custom-order-shipped';
  ALTER TYPE "public"."enum_notifications_route_key" ADD VALUE 'custom-order-detail';
  ALTER TYPE "public"."enum_notification_deliveries_template_key" ADD VALUE 'custom-order-deposit-paid' BEFORE 'admin-new-order';
  ALTER TYPE "public"."enum_notification_deliveries_template_key" ADD VALUE 'custom-order-balance-ready' BEFORE 'admin-new-order';
  ALTER TYPE "public"."enum_notification_deliveries_template_key" ADD VALUE 'custom-order-shipped' BEFORE 'admin-new-order';
  ALTER TABLE "sms_settings" ADD COLUMN "events_custom_order_deposit_paid_enabled" boolean DEFAULT false;
  ALTER TABLE "sms_settings" ADD COLUMN "events_custom_order_deposit_paid_template_name" varchar DEFAULT 'custom-order-deposit-paid';
  ALTER TABLE "sms_settings" ADD COLUMN "events_custom_order_balance_ready_enabled" boolean DEFAULT false;
  ALTER TABLE "sms_settings" ADD COLUMN "events_custom_order_balance_ready_template_name" varchar DEFAULT 'custom-order-balance-ready';
  ALTER TABLE "sms_settings" ADD COLUMN "events_custom_order_shipped_enabled" boolean DEFAULT false;
  ALTER TABLE "sms_settings" ADD COLUMN "events_custom_order_shipped_template_name" varchar DEFAULT 'custom-order-shipped';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "notifications" ALTER COLUMN "type" SET DATA TYPE text;
  DROP TYPE "public"."enum_notifications_type";
  CREATE TYPE "public"."enum_notifications_type" AS ENUM('order-placed', 'payment-confirmed', 'order-processing', 'order-shipped', 'order-delivered', 'order-cancelled', 'order-expired', 'payment-not-accepted', 'refund-issued');
  ALTER TABLE "notifications" ALTER COLUMN "type" SET DATA TYPE "public"."enum_notifications_type" USING "type"::"public"."enum_notifications_type";
  ALTER TABLE "notifications" ALTER COLUMN "route_key" SET DATA TYPE text;
  DROP TYPE "public"."enum_notifications_route_key";
  CREATE TYPE "public"."enum_notifications_route_key" AS ENUM('order-detail');
  ALTER TABLE "notifications" ALTER COLUMN "route_key" SET DATA TYPE "public"."enum_notifications_route_key" USING "route_key"::"public"."enum_notifications_route_key";
  ALTER TABLE "notification_deliveries" ALTER COLUMN "template_key" SET DATA TYPE text;
  DROP TYPE "public"."enum_notification_deliveries_template_key";
  CREATE TYPE "public"."enum_notification_deliveries_template_key" AS ENUM('otp', 'order-placed', 'payment-confirmed', 'order-processing', 'order-shipped', 'order-delivered', 'order-cancelled', 'order-expired', 'payment-not-accepted', 'refund-issued', 'admin-new-order', 'admin-order-cancelled', 'admin-refund-required', 'admin-low-stock', 'admin-sms-failing', 'admin-new-inquiry');
  ALTER TABLE "notification_deliveries" ALTER COLUMN "template_key" SET DATA TYPE "public"."enum_notification_deliveries_template_key" USING "template_key"::"public"."enum_notification_deliveries_template_key";
  ALTER TABLE "sms_settings" DROP COLUMN "events_custom_order_deposit_paid_enabled";
  ALTER TABLE "sms_settings" DROP COLUMN "events_custom_order_deposit_paid_template_name";
  ALTER TABLE "sms_settings" DROP COLUMN "events_custom_order_balance_ready_enabled";
  ALTER TABLE "sms_settings" DROP COLUMN "events_custom_order_balance_ready_template_name";
  ALTER TABLE "sms_settings" DROP COLUMN "events_custom_order_shipped_enabled";
  ALTER TABLE "sms_settings" DROP COLUMN "events_custom_order_shipped_template_name";`)
}
