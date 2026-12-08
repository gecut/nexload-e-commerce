import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_shipping_methods_available_in" AS ENUM('storefront', 'custom-order', 'both');
  ALTER TABLE "shipping_methods" ADD COLUMN "available_in" "enum_shipping_methods_available_in" DEFAULT 'storefront' NOT NULL;
  CREATE INDEX "shipping_methods_available_in_idx" ON "shipping_methods" USING btree ("available_in");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "shipping_methods_available_in_idx";
  ALTER TABLE "shipping_methods" DROP COLUMN "available_in";
  DROP TYPE "public"."enum_shipping_methods_available_in";`)
}
