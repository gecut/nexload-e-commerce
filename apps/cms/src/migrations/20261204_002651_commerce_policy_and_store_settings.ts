import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_commerce_policy_returns_accepted_reasons" AS ENUM('defect', 'wrong-item', 'size', 'change-of-mind');
  CREATE TYPE "public"."enum_commerce_policy_returns_window_starts_at" AS ENUM('delivered', 'shipped');
  CREATE TYPE "public"."enum_commerce_policy_returns_defect_shipping_paid_by" AS ENUM('shop', 'customer');
  CREATE TYPE "public"."enum_commerce_policy_returns_change_of_mind_shipping_paid_by" AS ENUM('shop', 'customer');
  CREATE TYPE "public"."enum_commerce_policy_cancellation_customer_cancel_until" AS ENUM('pending-payment', 'paid');
  CREATE TABLE "commerce_policy_returns_accepted_reasons" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_commerce_policy_returns_accepted_reasons",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "commerce_policy" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"returns_enabled" boolean DEFAULT true,
  	"returns_window_days" numeric DEFAULT 7,
  	"returns_window_starts_at" "enum_commerce_policy_returns_window_starts_at" DEFAULT 'delivered',
  	"returns_condition_text" varchar DEFAULT 'کالا باید استفاده‌نشده و در بسته‌بندی اولیه باشد.',
  	"returns_exclude_custom_made" boolean DEFAULT true,
  	"returns_defect_shipping_paid_by" "enum_commerce_policy_returns_defect_shipping_paid_by" DEFAULT 'shop',
  	"returns_change_of_mind_shipping_paid_by" "enum_commerce_policy_returns_change_of_mind_shipping_paid_by" DEFAULT 'customer',
  	"cancellation_customer_cancel_until" "enum_commerce_policy_cancellation_customer_cancel_until" DEFAULT 'paid',
  	"cancellation_reason_required" boolean DEFAULT true,
  	"shipping_free_shipping_threshold" numeric,
  	"reviews_buyers_only" boolean DEFAULT true,
  	"reviews_store_reviews_enabled" boolean DEFAULT false,
  	"reviews_approval_required" boolean DEFAULT true,
  	"inventory_low_stock_threshold" numeric DEFAULT 5,
  	"inventory_hide_out_of_stock" boolean DEFAULT false,
  	"cart_max_quantity_per_line" numeric DEFAULT 1000,
  	"cart_cart_lifetime_days" numeric DEFAULT 30,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "commerce_policy_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer
  );
  
  ALTER TABLE "store_settings" ADD COLUMN "tax_enabled" boolean DEFAULT false;
  ALTER TABLE "store_settings" ADD COLUMN "tax_rate_basis_points" numeric DEFAULT 1000;
  ALTER TABLE "store_settings" ADD COLUMN "tax_prices_include_tax" boolean DEFAULT true;
  ALTER TABLE "store_settings" ADD COLUMN "trust_enamad_id" varchar;
  ALTER TABLE "store_settings" ADD COLUMN "trust_enamad_code" varchar;
  ALTER TABLE "store_settings" ADD COLUMN "trust_samandehi_id" varchar;
  ALTER TABLE "store_settings" ADD COLUMN "trust_samandehi_code" varchar;
  ALTER TABLE "commerce_policy_returns_accepted_reasons" ADD CONSTRAINT "commerce_policy_returns_accepted_reasons_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."commerce_policy"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "commerce_policy_rels" ADD CONSTRAINT "commerce_policy_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."commerce_policy"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "commerce_policy_rels" ADD CONSTRAINT "commerce_policy_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "commerce_policy_returns_accepted_reasons_order_idx" ON "commerce_policy_returns_accepted_reasons" USING btree ("order");
  CREATE INDEX "commerce_policy_returns_accepted_reasons_parent_idx" ON "commerce_policy_returns_accepted_reasons" USING btree ("parent_id");
  CREATE INDEX "commerce_policy_rels_order_idx" ON "commerce_policy_rels" USING btree ("order");
  CREATE INDEX "commerce_policy_rels_parent_idx" ON "commerce_policy_rels" USING btree ("parent_id");
  CREATE INDEX "commerce_policy_rels_path_idx" ON "commerce_policy_rels" USING btree ("path");
  CREATE INDEX "commerce_policy_rels_categories_id_idx" ON "commerce_policy_rels" USING btree ("categories_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "commerce_policy_returns_accepted_reasons" CASCADE;
  DROP TABLE "commerce_policy" CASCADE;
  DROP TABLE "commerce_policy_rels" CASCADE;
  ALTER TABLE "store_settings" DROP COLUMN "tax_enabled";
  ALTER TABLE "store_settings" DROP COLUMN "tax_rate_basis_points";
  ALTER TABLE "store_settings" DROP COLUMN "tax_prices_include_tax";
  ALTER TABLE "store_settings" DROP COLUMN "trust_enamad_id";
  ALTER TABLE "store_settings" DROP COLUMN "trust_enamad_code";
  ALTER TABLE "store_settings" DROP COLUMN "trust_samandehi_id";
  ALTER TABLE "store_settings" DROP COLUMN "trust_samandehi_code";
  DROP TYPE "public"."enum_commerce_policy_returns_accepted_reasons";
  DROP TYPE "public"."enum_commerce_policy_returns_window_starts_at";
  DROP TYPE "public"."enum_commerce_policy_returns_defect_shipping_paid_by";
  DROP TYPE "public"."enum_commerce_policy_returns_change_of_mind_shipping_paid_by";
  DROP TYPE "public"."enum_commerce_policy_cancellation_customer_cancel_until";`)
}
