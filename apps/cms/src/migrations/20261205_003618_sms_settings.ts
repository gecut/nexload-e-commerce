import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "sms_settings_admin_phones" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"phone" varchar NOT NULL
  );
  
  CREATE TABLE "sms_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"enabled" boolean DEFAULT false,
  	"api_key" varchar,
  	"daily_limit_per_phone" numeric DEFAULT 10,
  	"events_otp_enabled" boolean DEFAULT false,
  	"events_otp_template_name" varchar DEFAULT 'otp',
  	"events_order_placed_enabled" boolean DEFAULT false,
  	"events_order_placed_template_name" varchar DEFAULT 'order-placed',
  	"events_payment_confirmed_enabled" boolean DEFAULT false,
  	"events_payment_confirmed_template_name" varchar DEFAULT 'payment-confirmed',
  	"events_order_processing_enabled" boolean DEFAULT false,
  	"events_order_processing_template_name" varchar DEFAULT 'order-processing',
  	"events_order_shipped_enabled" boolean DEFAULT false,
  	"events_order_shipped_template_name" varchar DEFAULT 'order-shipped',
  	"events_order_delivered_enabled" boolean DEFAULT false,
  	"events_order_delivered_template_name" varchar DEFAULT 'order-delivered',
  	"events_order_cancelled_enabled" boolean DEFAULT false,
  	"events_order_cancelled_template_name" varchar DEFAULT 'order-cancelled',
  	"events_order_expired_enabled" boolean DEFAULT false,
  	"events_order_expired_template_name" varchar DEFAULT 'order-expired',
  	"events_payment_not_accepted_enabled" boolean DEFAULT false,
  	"events_payment_not_accepted_template_name" varchar DEFAULT 'payment-not-accepted',
  	"events_refund_issued_enabled" boolean DEFAULT false,
  	"events_refund_issued_template_name" varchar DEFAULT 'refund-issued',
  	"events_admin_new_order_enabled" boolean DEFAULT false,
  	"events_admin_new_order_template_name" varchar DEFAULT 'admin-new-order',
  	"events_admin_order_cancelled_enabled" boolean DEFAULT false,
  	"events_admin_order_cancelled_template_name" varchar DEFAULT 'admin-order-cancelled',
  	"events_admin_refund_required_enabled" boolean DEFAULT false,
  	"events_admin_refund_required_template_name" varchar DEFAULT 'admin-refund-required',
  	"events_admin_low_stock_enabled" boolean DEFAULT false,
  	"events_admin_low_stock_template_name" varchar DEFAULT 'admin-low-stock',
  	"events_admin_sms_failing_enabled" boolean DEFAULT false,
  	"events_admin_sms_failing_template_name" varchar DEFAULT 'admin-sms-failing',
  	"events_admin_new_inquiry_enabled" boolean DEFAULT false,
  	"events_admin_new_inquiry_template_name" varchar DEFAULT 'admin-new-inquiry',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "sms_settings_admin_phones" ADD CONSTRAINT "sms_settings_admin_phones_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sms_settings"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "sms_settings_admin_phones_order_idx" ON "sms_settings_admin_phones" USING btree ("_order");
  CREATE INDEX "sms_settings_admin_phones_parent_id_idx" ON "sms_settings_admin_phones" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "sms_settings_admin_phones" CASCADE;
  DROP TABLE "sms_settings" CASCADE;`)
}
