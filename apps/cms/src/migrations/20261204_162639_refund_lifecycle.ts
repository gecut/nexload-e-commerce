import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_payment_refunds_status" AS ENUM('pending', 'paid', 'rejected');
  CREATE TYPE "public"."enum_payment_refunds_cause" AS ENUM('order-cancelled', 'return', 'verification-incident', 'other');
  ALTER TABLE "payment_refunds" ALTER COLUMN "provider_reference" DROP NOT NULL;
  ALTER TABLE "payment_refunds" ALTER COLUMN "recorded_by_id" DROP NOT NULL;
  ALTER TABLE "payment_refunds" ALTER COLUMN "recorded_at" DROP NOT NULL;
  ALTER TABLE "payment_refunds" ADD COLUMN "status" "enum_payment_refunds_status" DEFAULT 'pending';
  ALTER TABLE "payment_refunds" ADD COLUMN "cause" "enum_payment_refunds_cause" DEFAULT 'other';
  ALTER TABLE "payment_refunds" ADD COLUMN "destination_sheba" varchar;
  ALTER TABLE "payment_refunds" ADD COLUMN "destination_card_number" varchar;
  ALTER TABLE "payment_refunds" ADD COLUMN "destination_holder_name" varchar;
  ALTER TABLE "payment_refunds" ADD COLUMN "transferred_at" timestamp(3) with time zone;
  ALTER TABLE "payment_refunds" ADD COLUMN "requested_by_id" integer;
  ALTER TABLE "payment_refunds" ADD COLUMN "rejection_note" varchar;
  ALTER TABLE "payment_refunds" ADD CONSTRAINT "payment_refunds_requested_by_id_staff_id_fk" FOREIGN KEY ("requested_by_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "payment_refunds_status_idx" ON "payment_refunds" USING btree ("status");
  CREATE INDEX "payment_refunds_cause_idx" ON "payment_refunds" USING btree ("cause");
  CREATE INDEX "payment_refunds_requested_by_idx" ON "payment_refunds" USING btree ("requested_by_id");`)
  // Rows recorded before the lifecycle: a failed one was refused, every other one was paid.
  await db.execute(sql`
  UPDATE "payment_refunds" SET "status" = 'rejected' WHERE "outcome" = 'failed';
  UPDATE "payment_refunds" SET "status" = 'paid', "transferred_at" = "recorded_at" WHERE "outcome" IS DISTINCT FROM 'failed';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payment_refunds" DROP CONSTRAINT "payment_refunds_requested_by_id_staff_id_fk";
  
  DROP INDEX "payment_refunds_status_idx";
  DROP INDEX "payment_refunds_cause_idx";
  DROP INDEX "payment_refunds_requested_by_idx";
  ALTER TABLE "payment_refunds" ALTER COLUMN "provider_reference" SET NOT NULL;
  ALTER TABLE "payment_refunds" ALTER COLUMN "recorded_by_id" SET NOT NULL;
  ALTER TABLE "payment_refunds" ALTER COLUMN "recorded_at" SET NOT NULL;
  ALTER TABLE "payment_refunds" DROP COLUMN "status";
  ALTER TABLE "payment_refunds" DROP COLUMN "cause";
  ALTER TABLE "payment_refunds" DROP COLUMN "destination_sheba";
  ALTER TABLE "payment_refunds" DROP COLUMN "destination_card_number";
  ALTER TABLE "payment_refunds" DROP COLUMN "destination_holder_name";
  ALTER TABLE "payment_refunds" DROP COLUMN "transferred_at";
  ALTER TABLE "payment_refunds" DROP COLUMN "requested_by_id";
  ALTER TABLE "payment_refunds" DROP COLUMN "rejection_note";
  DROP TYPE "public"."enum_payment_refunds_status";
  DROP TYPE "public"."enum_payment_refunds_cause";`)
}
