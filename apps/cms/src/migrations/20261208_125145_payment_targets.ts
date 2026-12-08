import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_payments_target_type" AS ENUM('order', 'custom-order');
  CREATE TYPE "public"."enum_payments_purpose" AS ENUM('full', 'deposit', 'balance');
  DROP INDEX "payments_order_idx";
  ALTER TABLE "payments" ALTER COLUMN "order_id" DROP NOT NULL;
  ALTER TABLE "payments" ADD COLUMN "target_type" "enum_payments_target_type" DEFAULT 'order' NOT NULL;
  ALTER TABLE "payments" ADD COLUMN "purpose" "enum_payments_purpose" DEFAULT 'full' NOT NULL;
  ALTER TABLE "payments" ADD COLUMN "custom_order_id" integer;
  -- Every existing payment pays a storefront order in full; the column defaults already set this, the update states it.
  UPDATE "payments" SET "target_type" = 'order', "purpose" = 'full' WHERE "order_id" IS NOT NULL;
  ALTER TABLE "payments" ADD CONSTRAINT "payments_custom_order_id_custom_orders_id_fk" FOREIGN KEY ("custom_order_id") REFERENCES "public"."custom_orders"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "payments_target_type_idx" ON "payments" USING btree ("target_type");
  CREATE INDEX "payments_purpose_idx" ON "payments" USING btree ("purpose");
  CREATE INDEX "payments_custom_order_idx" ON "payments" USING btree ("custom_order_id");
  CREATE UNIQUE INDEX "order_purpose_idx" ON "payments" USING btree ("order_id","purpose") WHERE "order_id" IS NOT NULL;
  CREATE UNIQUE INDEX "customOrder_purpose_idx" ON "payments" USING btree ("custom_order_id","purpose") WHERE "custom_order_id" IS NOT NULL;
  CREATE INDEX "payments_order_idx" ON "payments" USING btree ("order_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payments" DROP CONSTRAINT "payments_custom_order_id_custom_orders_id_fk";
  
  DROP INDEX "payments_target_type_idx";
  DROP INDEX "payments_purpose_idx";
  DROP INDEX "payments_custom_order_idx";
  DROP INDEX "order_purpose_idx";
  DROP INDEX "customOrder_purpose_idx";
  DROP INDEX "payments_order_idx";
  ALTER TABLE "payments" ALTER COLUMN "order_id" SET NOT NULL;
  CREATE UNIQUE INDEX "payments_order_idx" ON "payments" USING btree ("order_id");
  ALTER TABLE "payments" DROP COLUMN "target_type";
  ALTER TABLE "payments" DROP COLUMN "purpose";
  ALTER TABLE "payments" DROP COLUMN "custom_order_id";
  DROP TYPE "public"."enum_payments_target_type";
  DROP TYPE "public"."enum_payments_purpose";`)
}
