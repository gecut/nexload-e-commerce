import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_payment_attempts_rejection_reason" AS ENUM('order-expired', 'order-cancelled', 'order-already-paid', 'amount-mismatch', 'session-expired');
  ALTER TYPE "public"."enum_order_events_type" ADD VALUE 'payment-rejected' BEFORE 'paid';
  ALTER TYPE "public"."enum_payment_attempts_status" ADD VALUE 'verifying' BEFORE 'verified';
  ALTER TYPE "public"."enum_payment_attempts_status" ADD VALUE 'rejected';
  ALTER TABLE "payment_attempts" ADD COLUMN "rejection_reason" "enum_payment_attempts_rejection_reason";
  ALTER TABLE "payment_attempts" ADD COLUMN "verifying_until" timestamp(3) with time zone;
  CREATE INDEX "payment_attempts_rejection_reason_idx" ON "payment_attempts" USING btree ("rejection_reason");
  CREATE INDEX "payment_attempts_verifying_until_idx" ON "payment_attempts" USING btree ("verifying_until");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "order_events" ALTER COLUMN "type" SET DATA TYPE text;
  DROP TYPE "public"."enum_order_events_type";
  CREATE TYPE "public"."enum_order_events_type" AS ENUM('placed', 'payment-attempted', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'expired', 'refunded');
  ALTER TABLE "order_events" ALTER COLUMN "type" SET DATA TYPE "public"."enum_order_events_type" USING "type"::"public"."enum_order_events_type";
  ALTER TABLE "payment_attempts" ALTER COLUMN "status" SET DATA TYPE text;
  ALTER TABLE "payment_attempts" ALTER COLUMN "status" SET DEFAULT 'created'::text;
  DROP TYPE "public"."enum_payment_attempts_status";
  CREATE TYPE "public"."enum_payment_attempts_status" AS ENUM('created', 'redirected', 'verified', 'failed', 'expired', 'cancelled');
  ALTER TABLE "payment_attempts" ALTER COLUMN "status" SET DEFAULT 'created'::"public"."enum_payment_attempts_status";
  ALTER TABLE "payment_attempts" ALTER COLUMN "status" SET DATA TYPE "public"."enum_payment_attempts_status" USING "status"::"public"."enum_payment_attempts_status";
  DROP INDEX "payment_attempts_rejection_reason_idx";
  DROP INDEX "payment_attempts_verifying_until_idx";
  ALTER TABLE "payment_attempts" DROP COLUMN "rejection_reason";
  ALTER TABLE "payment_attempts" DROP COLUMN "verifying_until";
  DROP TYPE "public"."enum_payment_attempts_rejection_reason";`)
}
