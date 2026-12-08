import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE SEQUENCE IF NOT EXISTS commerce_custom_order_number_seq START WITH 1;
   CREATE TYPE "public"."enum_custom_orders_status" AS ENUM('awaiting-deposit', 'deposit-paid', 'design-review', 'in-production', 'awaiting-balance', 'ready-to-ship', 'shipped', 'delivered', 'cancelled', 'expired');
  CREATE TYPE "public"."enum_custom_orders_shipping_method_snapshot_payment_mode" AS ENUM('prepaid', 'pay-on-delivery');
  CREATE TYPE "public"."enum_custom_orders_shipping_method_snapshot_provider" AS ENUM('post', 'tipax', 'courier', 'freight', 'pickup', 'other');
  CREATE TYPE "public"."enum_custom_order_files_uploaded_by_type" AS ENUM('customer', 'staff');
  CREATE TYPE "public"."enum_custom_order_events_type" AS ENUM('placed', 'deposit-attempted', 'deposit-rejected', 'deposit-paid', 'design-review', 'in-production', 'awaiting-balance', 'balance-attempted', 'balance-rejected', 'ready-to-ship', 'shipped', 'delivered', 'cancelled', 'expired', 'file-replaced', 'adjustment-added', 'refunded');
  CREATE TYPE "public"."enum_custom_order_events_from_status" AS ENUM('awaiting-deposit', 'deposit-paid', 'design-review', 'in-production', 'awaiting-balance', 'ready-to-ship', 'shipped', 'delivered', 'cancelled', 'expired');
  CREATE TYPE "public"."enum_custom_order_events_to_status" AS ENUM('awaiting-deposit', 'deposit-paid', 'design-review', 'in-production', 'awaiting-balance', 'ready-to-ship', 'shipped', 'delivered', 'cancelled', 'expired');
  CREATE TYPE "public"."enum_custom_order_events_actor" AS ENUM('customer', 'staff', 'system');
  CREATE TABLE "custom_orders" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"number" varchar NOT NULL,
  	"customer_id" integer NOT NULL,
  	"idempotency_key" varchar NOT NULL,
  	"status" "enum_custom_orders_status" DEFAULT 'awaiting-deposit',
  	"deposit_deadline" timestamp(3) with time zone NOT NULL,
  	"total_quantity" numeric NOT NULL,
  	"goods_total" numeric NOT NULL,
  	"tax_amount" numeric DEFAULT 0 NOT NULL,
  	"tax_added_to_total" numeric DEFAULT 0 NOT NULL,
  	"order_total" numeric NOT NULL,
  	"deposit_rate_basis_points" numeric NOT NULL,
  	"deposit_amount" numeric NOT NULL,
  	"shipping_amount" numeric DEFAULT 0 NOT NULL,
  	"adjustment_total" numeric DEFAULT 0 NOT NULL,
  	"tax_snapshot_rate_basis_points" numeric,
  	"tax_snapshot_prices_include_tax" boolean DEFAULT false,
  	"customer_snapshot_first_name" varchar NOT NULL,
  	"customer_snapshot_last_name" varchar NOT NULL,
  	"customer_snapshot_phone" varchar NOT NULL,
  	"shipping_address_snapshot_recipient_first_name" varchar NOT NULL,
  	"shipping_address_snapshot_recipient_last_name" varchar NOT NULL,
  	"shipping_address_snapshot_recipient_phone" varchar NOT NULL,
  	"shipping_address_snapshot_province" varchar NOT NULL,
  	"shipping_address_snapshot_city" varchar NOT NULL,
  	"shipping_address_snapshot_postal_code" varchar NOT NULL,
  	"shipping_address_snapshot_address_line" varchar NOT NULL,
  	"shipping_address_snapshot_plaque" varchar NOT NULL,
  	"shipping_address_snapshot_unit" varchar,
  	"shipping_method_snapshot_code" varchar NOT NULL,
  	"shipping_method_snapshot_delivery_estimate" varchar NOT NULL,
  	"shipping_method_snapshot_free_above" numeric,
  	"shipping_method_snapshot_payment_mode" "enum_custom_orders_shipping_method_snapshot_payment_mode",
  	"shipping_method_snapshot_price" numeric NOT NULL,
  	"shipping_method_snapshot_provider" "enum_custom_orders_shipping_method_snapshot_provider",
  	"shipping_method_snapshot_title" varchar NOT NULL,
  	"shipping_method_snapshot_tracking_url_template" varchar,
  	"configuration_snapshot" jsonb NOT NULL,
  	"notes" varchar,
  	"tracking_code" varchar,
  	"cancellation_reason" varchar,
  	"cancelled_at" timestamp(3) with time zone,
  	"shipped_at" timestamp(3) with time zone,
  	"delivered_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "custom_order_files" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"custom_order_id" integer NOT NULL,
  	"placement_code" varchar NOT NULL,
  	"active" boolean DEFAULT true,
  	"uploaded_by_type" "enum_custom_order_files_uploaded_by_type" NOT NULL,
  	"uploaded_by_name" varchar NOT NULL,
  	"replacement_reason" varchar,
  	"replaced_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric
  );
  
  CREATE TABLE "custom_order_adjustments" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"custom_order_id" integer NOT NULL,
  	"amount" numeric NOT NULL,
  	"reason" varchar NOT NULL,
  	"actor_id" varchar NOT NULL,
  	"actor_name" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "custom_order_events" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"custom_order_id" integer NOT NULL,
  	"type" "enum_custom_order_events_type" NOT NULL,
  	"from_status" "enum_custom_order_events_from_status",
  	"to_status" "enum_custom_order_events_to_status",
  	"actor" "enum_custom_order_events_actor" NOT NULL,
  	"actor_id" varchar,
  	"actor_name" varchar NOT NULL,
  	"note" varchar,
  	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "notifications" ADD COLUMN "custom_order_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "custom_orders_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "custom_order_files_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "custom_order_adjustments_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "custom_order_events_id" integer;
  ALTER TABLE "custom_orders" ADD CONSTRAINT "custom_orders_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "custom_order_files" ADD CONSTRAINT "custom_order_files_custom_order_id_custom_orders_id_fk" FOREIGN KEY ("custom_order_id") REFERENCES "public"."custom_orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "custom_order_adjustments" ADD CONSTRAINT "custom_order_adjustments_custom_order_id_custom_orders_id_fk" FOREIGN KEY ("custom_order_id") REFERENCES "public"."custom_orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "custom_order_events" ADD CONSTRAINT "custom_order_events_custom_order_id_custom_orders_id_fk" FOREIGN KEY ("custom_order_id") REFERENCES "public"."custom_orders"("id") ON DELETE set null ON UPDATE no action;
  CREATE UNIQUE INDEX "custom_orders_number_idx" ON "custom_orders" USING btree ("number");
  CREATE INDEX "custom_orders_customer_idx" ON "custom_orders" USING btree ("customer_id");
  CREATE INDEX "custom_orders_idempotency_key_idx" ON "custom_orders" USING btree ("idempotency_key");
  CREATE INDEX "custom_orders_status_idx" ON "custom_orders" USING btree ("status");
  CREATE INDEX "custom_orders_deposit_deadline_idx" ON "custom_orders" USING btree ("deposit_deadline");
  CREATE INDEX "custom_orders_tracking_code_idx" ON "custom_orders" USING btree ("tracking_code");
  CREATE INDEX "custom_orders_updated_at_idx" ON "custom_orders" USING btree ("updated_at");
  CREATE INDEX "custom_orders_created_at_idx" ON "custom_orders" USING btree ("created_at");
  CREATE UNIQUE INDEX "customer_idempotencyKey_1_idx" ON "custom_orders" USING btree ("customer_id","idempotency_key");
  CREATE INDEX "custom_order_files_custom_order_idx" ON "custom_order_files" USING btree ("custom_order_id");
  CREATE INDEX "custom_order_files_placement_code_idx" ON "custom_order_files" USING btree ("placement_code");
  CREATE INDEX "custom_order_files_active_idx" ON "custom_order_files" USING btree ("active");
  CREATE INDEX "custom_order_files_updated_at_idx" ON "custom_order_files" USING btree ("updated_at");
  CREATE INDEX "custom_order_files_created_at_idx" ON "custom_order_files" USING btree ("created_at");
  CREATE UNIQUE INDEX "custom_order_files_filename_idx" ON "custom_order_files" USING btree ("filename");
  CREATE INDEX "custom_order_adjustments_custom_order_idx" ON "custom_order_adjustments" USING btree ("custom_order_id");
  CREATE INDEX "custom_order_adjustments_updated_at_idx" ON "custom_order_adjustments" USING btree ("updated_at");
  CREATE INDEX "custom_order_adjustments_created_at_idx" ON "custom_order_adjustments" USING btree ("created_at");
  CREATE INDEX "custom_order_events_custom_order_idx" ON "custom_order_events" USING btree ("custom_order_id");
  CREATE INDEX "custom_order_events_type_idx" ON "custom_order_events" USING btree ("type");
  CREATE INDEX "custom_order_events_updated_at_idx" ON "custom_order_events" USING btree ("updated_at");
  CREATE INDEX "custom_order_events_created_at_idx" ON "custom_order_events" USING btree ("created_at");
  ALTER TABLE "notifications" ADD CONSTRAINT "notifications_custom_order_id_custom_orders_id_fk" FOREIGN KEY ("custom_order_id") REFERENCES "public"."custom_orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_custom_orders_fk" FOREIGN KEY ("custom_orders_id") REFERENCES "public"."custom_orders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_custom_order_files_fk" FOREIGN KEY ("custom_order_files_id") REFERENCES "public"."custom_order_files"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_custom_order_adjustments_fk" FOREIGN KEY ("custom_order_adjustments_id") REFERENCES "public"."custom_order_adjustments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_custom_order_events_fk" FOREIGN KEY ("custom_order_events_id") REFERENCES "public"."custom_order_events"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "notifications_custom_order_idx" ON "notifications" USING btree ("custom_order_id");
  CREATE INDEX "payload_locked_documents_rels_custom_orders_id_idx" ON "payload_locked_documents_rels" USING btree ("custom_orders_id");
  CREATE INDEX "payload_locked_documents_rels_custom_order_files_id_idx" ON "payload_locked_documents_rels" USING btree ("custom_order_files_id");
  CREATE INDEX "payload_locked_documents_rels_custom_order_adjustments_i_idx" ON "payload_locked_documents_rels" USING btree ("custom_order_adjustments_id");
  CREATE INDEX "payload_locked_documents_rels_custom_order_events_id_idx" ON "payload_locked_documents_rels" USING btree ("custom_order_events_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP SEQUENCE IF EXISTS commerce_custom_order_number_seq;
   ALTER TABLE "custom_orders" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "custom_order_files" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "custom_order_adjustments" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "custom_order_events" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "custom_orders" CASCADE;
  DROP TABLE "custom_order_files" CASCADE;
  DROP TABLE "custom_order_adjustments" CASCADE;
  DROP TABLE "custom_order_events" CASCADE;
  ALTER TABLE "notifications" DROP CONSTRAINT "notifications_custom_order_id_custom_orders_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_custom_orders_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_custom_order_files_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_custom_order_adjustments_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_custom_order_events_fk";
  
  DROP INDEX "notifications_custom_order_idx";
  DROP INDEX "payload_locked_documents_rels_custom_orders_id_idx";
  DROP INDEX "payload_locked_documents_rels_custom_order_files_id_idx";
  DROP INDEX "payload_locked_documents_rels_custom_order_adjustments_i_idx";
  DROP INDEX "payload_locked_documents_rels_custom_order_events_id_idx";
  ALTER TABLE "notifications" DROP COLUMN "custom_order_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "custom_orders_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "custom_order_files_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "custom_order_adjustments_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "custom_order_events_id";
  DROP TYPE "public"."enum_custom_orders_status";
  DROP TYPE "public"."enum_custom_orders_shipping_method_snapshot_payment_mode";
  DROP TYPE "public"."enum_custom_orders_shipping_method_snapshot_provider";
  DROP TYPE "public"."enum_custom_order_files_uploaded_by_type";
  DROP TYPE "public"."enum_custom_order_events_type";
  DROP TYPE "public"."enum_custom_order_events_from_status";
  DROP TYPE "public"."enum_custom_order_events_to_status";
  DROP TYPE "public"."enum_custom_order_events_actor";`)
}
