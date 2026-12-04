import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_payment_attempts_status" ADD VALUE 'cancelled';
  ALTER TABLE "orders" ADD COLUMN "cancelled_at" timestamp(3) with time zone;
  ALTER TABLE "orders" ADD COLUMN "cancellation_reason" varchar;
  ALTER TABLE "orders" ADD COLUMN "source_cart_id" integer;
  ALTER TABLE "orders" ADD CONSTRAINT "orders_source_cart_id_carts_id_fk" FOREIGN KEY ("source_cart_id") REFERENCES "public"."carts"("id") ON DELETE set null ON UPDATE no action;
  CREATE UNIQUE INDEX "orders_source_cart_idx" ON "orders" USING btree ("source_cart_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "orders" DROP CONSTRAINT "orders_source_cart_id_carts_id_fk";
  
  ALTER TABLE "payment_attempts" ALTER COLUMN "status" SET DATA TYPE text;
  ALTER TABLE "payment_attempts" ALTER COLUMN "status" SET DEFAULT 'created'::text;
  DROP TYPE "public"."enum_payment_attempts_status";
  CREATE TYPE "public"."enum_payment_attempts_status" AS ENUM('created', 'redirected', 'verified', 'failed', 'expired');
  ALTER TABLE "payment_attempts" ALTER COLUMN "status" SET DEFAULT 'created'::"public"."enum_payment_attempts_status";
  ALTER TABLE "payment_attempts" ALTER COLUMN "status" SET DATA TYPE "public"."enum_payment_attempts_status" USING "status"::"public"."enum_payment_attempts_status";
  DROP INDEX "orders_source_cart_idx";
  ALTER TABLE "orders" DROP COLUMN "cancelled_at";
  ALTER TABLE "orders" DROP COLUMN "cancellation_reason";
  ALTER TABLE "orders" DROP COLUMN "source_cart_id";`)
}
