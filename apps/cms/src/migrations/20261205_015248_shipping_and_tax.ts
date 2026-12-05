import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_shipping_methods_provinces" AS ENUM('tehran', 'alborz', 'isfahan', 'fars', 'khorasan-razavi', 'east-azerbaijan', 'west-azerbaijan', 'ardabil', 'gilan', 'mazandaran', 'golestan', 'qazvin', 'zanjan', 'qom', 'markazi', 'hamadan', 'kurdistan', 'kermanshah', 'ilam', 'lorestan', 'khuzestan', 'chaharmahal-bakhtiari', 'kohgiluyeh-boyer-ahmad', 'bushehr', 'hormozgan', 'kerman', 'yazd', 'semnan', 'south-khorasan', 'north-khorasan', 'sistan-baluchestan');
  CREATE TYPE "public"."enum_shipping_methods_provider" AS ENUM('post', 'tipax', 'courier', 'freight', 'pickup', 'other');
  CREATE TYPE "public"."enum_shipping_methods_payment_mode" AS ENUM('prepaid', 'pay-on-delivery');
  CREATE TYPE "public"."enum_orders_shipping_method_snapshot_payment_mode" AS ENUM('prepaid', 'pay-on-delivery');
  CREATE TYPE "public"."enum_orders_shipping_method_snapshot_provider" AS ENUM('post', 'tipax', 'courier', 'freight', 'pickup', 'other');
  CREATE TABLE "shipping_methods_provinces" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_shipping_methods_provinces",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  ALTER TABLE "shipping_methods" ADD COLUMN "provider" "enum_shipping_methods_provider" DEFAULT 'other' NOT NULL;
  ALTER TABLE "shipping_methods" ADD COLUMN "description" varchar;
  ALTER TABLE "shipping_methods" ADD COLUMN "payment_mode" "enum_shipping_methods_payment_mode" DEFAULT 'prepaid' NOT NULL;
  ALTER TABLE "shipping_methods" ADD COLUMN "tracking_url_template" varchar;
  ALTER TABLE "shipping_methods" ADD COLUMN "minimum_order_amount" numeric;
  ALTER TABLE "shipping_methods" ADD COLUMN "maximum_order_amount" numeric;
  ALTER TABLE "shipping_methods" ADD COLUMN "minimum_item_count" numeric;
  ALTER TABLE "orders" ADD COLUMN "tracking_code" varchar;
  ALTER TABLE "orders" ADD COLUMN "shipped_at" timestamp(3) with time zone;
  ALTER TABLE "orders" ADD COLUMN "delivered_at" timestamp(3) with time zone;
  ALTER TABLE "orders" ADD COLUMN "tax_amount" numeric DEFAULT 0 NOT NULL;
  ALTER TABLE "orders" ADD COLUMN "tax_snapshot_rate_basis_points" numeric;
  ALTER TABLE "orders" ADD COLUMN "tax_snapshot_prices_include_tax" boolean DEFAULT false;
  ALTER TABLE "orders" ADD COLUMN "shipping_method_snapshot_payment_mode" "enum_orders_shipping_method_snapshot_payment_mode";
  ALTER TABLE "orders" ADD COLUMN "shipping_method_snapshot_provider" "enum_orders_shipping_method_snapshot_provider";
  ALTER TABLE "orders" ADD COLUMN "shipping_method_snapshot_tracking_url_template" varchar;
  ALTER TABLE "shipping_methods_provinces" ADD CONSTRAINT "shipping_methods_provinces_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."shipping_methods"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "shipping_methods_provinces_order_idx" ON "shipping_methods_provinces" USING btree ("order");
  CREATE INDEX "shipping_methods_provinces_parent_idx" ON "shipping_methods_provinces" USING btree ("parent_id");
  CREATE INDEX "orders_tracking_code_idx" ON "orders" USING btree ("tracking_code");
  UPDATE "shipping_methods" SET "provider" = "code"::"enum_shipping_methods_provider" WHERE "code" IN ('post','tipax','courier','freight','pickup');`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "shipping_methods_provinces" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "shipping_methods_provinces" CASCADE;
  DROP INDEX "orders_tracking_code_idx";
  ALTER TABLE "shipping_methods" DROP COLUMN "provider";
  ALTER TABLE "shipping_methods" DROP COLUMN "description";
  ALTER TABLE "shipping_methods" DROP COLUMN "payment_mode";
  ALTER TABLE "shipping_methods" DROP COLUMN "tracking_url_template";
  ALTER TABLE "shipping_methods" DROP COLUMN "minimum_order_amount";
  ALTER TABLE "shipping_methods" DROP COLUMN "maximum_order_amount";
  ALTER TABLE "shipping_methods" DROP COLUMN "minimum_item_count";
  ALTER TABLE "orders" DROP COLUMN "tracking_code";
  ALTER TABLE "orders" DROP COLUMN "shipped_at";
  ALTER TABLE "orders" DROP COLUMN "delivered_at";
  ALTER TABLE "orders" DROP COLUMN "tax_amount";
  ALTER TABLE "orders" DROP COLUMN "tax_snapshot_rate_basis_points";
  ALTER TABLE "orders" DROP COLUMN "tax_snapshot_prices_include_tax";
  ALTER TABLE "orders" DROP COLUMN "shipping_method_snapshot_payment_mode";
  ALTER TABLE "orders" DROP COLUMN "shipping_method_snapshot_provider";
  ALTER TABLE "orders" DROP COLUMN "shipping_method_snapshot_tracking_url_template";
  DROP TYPE "public"."enum_shipping_methods_provinces";
  DROP TYPE "public"."enum_shipping_methods_provider";
  DROP TYPE "public"."enum_shipping_methods_payment_mode";
  DROP TYPE "public"."enum_orders_shipping_method_snapshot_payment_mode";
  DROP TYPE "public"."enum_orders_shipping_method_snapshot_provider";`)
}
