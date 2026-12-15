import { type MigrateDownArgs, type MigrateUpArgs, sql } from "@payloadcms/db-postgres";

/*
 * Hand-written. Frees the slugs `payment-attempts`, `payment-verifications` and
 * `payment-refunds` for the @nexload-sdk/payment plugin (spec decision D1, option A):
 * the shop tables become `legacy_payment_attempts`, `legacy_payment_verifications`
 * and `order_refunds`. Renames only: no row is read, written or deleted, and `down`
 * reverses every statement in reverse order.
 *
 * Sequences, primary keys and indexes are renamed too: index and sequence names share
 * the schema namespace, so the SDK tables would collide with the old names.
 * `payment_idempotencyKey_idx` and `provider_providerReference_idx` keep their names:
 * Payload derives compound index names from the fields, not the table.
 * Names over 63 characters are the truncated forms Payload computes.
 */

export async function up({ db, }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "payment_attempts" RENAME TO "legacy_payment_attempts";
    ALTER TABLE "payment_verifications" RENAME TO "legacy_payment_verifications";
    ALTER TABLE "payment_refunds" RENAME TO "order_refunds";
    ALTER SEQUENCE "public"."payment_attempts_id_seq" RENAME TO "legacy_payment_attempts_id_seq";
    ALTER SEQUENCE "public"."payment_verifications_id_seq" RENAME TO "legacy_payment_verifications_id_seq";
    ALTER SEQUENCE "public"."payment_refunds_id_seq" RENAME TO "order_refunds_id_seq";
    ALTER TYPE "public"."enum_payment_attempts_status" RENAME TO "enum_legacy_payment_attempts_status";
    ALTER TYPE "public"."enum_payment_attempts_rejection_reason" RENAME TO "enum_legacy_payment_attempts_rejection_reason";
    ALTER TYPE "public"."enum_payment_verifications_outcome" RENAME TO "enum_legacy_payment_verifications_outcome";
    ALTER TYPE "public"."enum_payment_refunds_status" RENAME TO "enum_order_refunds_status";
    ALTER TYPE "public"."enum_payment_refunds_cause" RENAME TO "enum_order_refunds_cause";
    ALTER TYPE "public"."enum_payment_refunds_outcome" RENAME TO "enum_order_refunds_outcome";
    ALTER TABLE "legacy_payment_attempts" RENAME CONSTRAINT "payment_attempts_pkey" TO "legacy_payment_attempts_pkey";
    ALTER TABLE "legacy_payment_verifications" RENAME CONSTRAINT "payment_verifications_pkey" TO "legacy_payment_verifications_pkey";
    ALTER TABLE "order_refunds" RENAME CONSTRAINT "payment_refunds_pkey" TO "order_refunds_pkey";
    ALTER TABLE "legacy_payment_attempts" RENAME CONSTRAINT "payment_attempts_payment_id_payments_id_fk" TO "legacy_payment_attempts_payment_id_payments_id_fk";
    ALTER TABLE "legacy_payment_verifications" RENAME CONSTRAINT "payment_verifications_attempt_id_payment_attempts_id_fk" TO "legacy_payment_verifications_attempt_id_legacy_paym_cd0a7926_fk";
    ALTER TABLE "order_refunds" RENAME CONSTRAINT "payment_refunds_payment_id_payments_id_fk" TO "order_refunds_payment_id_payments_id_fk";
    ALTER TABLE "order_refunds" RENAME CONSTRAINT "payment_refunds_requested_by_id_staff_id_fk" TO "order_refunds_requested_by_id_staff_id_fk";
    ALTER TABLE "order_refunds" RENAME CONSTRAINT "payment_refunds_recorded_by_id_staff_id_fk" TO "order_refunds_recorded_by_id_staff_id_fk";
    ALTER TABLE "payload_locked_documents_rels" RENAME CONSTRAINT "payload_locked_documents_rels_payment_attempts_fk" TO "payload_locked_documents_rels_legacy_payment_attempts_fk";
    ALTER TABLE "payload_locked_documents_rels" RENAME CONSTRAINT "payload_locked_documents_rels_payment_verifications_fk" TO "payload_locked_documents_rels_legacy_payment_verification_fk";
    ALTER TABLE "payload_locked_documents_rels" RENAME CONSTRAINT "payload_locked_documents_rels_payment_refunds_fk" TO "payload_locked_documents_rels_order_refunds_fk";
    ALTER INDEX "public"."payment_attempts_payment_idx" RENAME TO "legacy_payment_attempts_payment_idx";
    ALTER INDEX "public"."payment_attempts_idempotency_key_idx" RENAME TO "legacy_payment_attempts_idempotency_key_idx";
    ALTER INDEX "public"."payment_attempts_provider_idx" RENAME TO "legacy_payment_attempts_provider_idx";
    ALTER INDEX "public"."payment_attempts_authority_idx" RENAME TO "legacy_payment_attempts_authority_idx";
    ALTER INDEX "public"."payment_attempts_status_idx" RENAME TO "legacy_payment_attempts_status_idx";
    ALTER INDEX "public"."payment_attempts_rejection_reason_idx" RENAME TO "legacy_payment_attempts_rejection_reason_idx";
    ALTER INDEX "public"."payment_attempts_verifying_until_idx" RENAME TO "legacy_payment_attempts_verifying_until_idx";
    ALTER INDEX "public"."payment_attempts_expires_at_idx" RENAME TO "legacy_payment_attempts_expires_at_idx";
    ALTER INDEX "public"."payment_attempts_updated_at_idx" RENAME TO "legacy_payment_attempts_updated_at_idx";
    ALTER INDEX "public"."payment_attempts_created_at_idx" RENAME TO "legacy_payment_attempts_created_at_idx";
    ALTER INDEX "public"."payment_verifications_attempt_idx" RENAME TO "legacy_payment_verifications_attempt_idx";
    ALTER INDEX "public"."payment_verifications_provider_idx" RENAME TO "legacy_payment_verifications_provider_idx";
    ALTER INDEX "public"."payment_verifications_provider_reference_idx" RENAME TO "legacy_payment_verifications_provider_reference_idx";
    ALTER INDEX "public"."payment_verifications_received_at_idx" RENAME TO "legacy_payment_verifications_received_at_idx";
    ALTER INDEX "public"."payment_verifications_updated_at_idx" RENAME TO "legacy_payment_verifications_updated_at_idx";
    ALTER INDEX "public"."payment_verifications_created_at_idx" RENAME TO "legacy_payment_verifications_created_at_idx";
    ALTER INDEX "public"."payment_refunds_payment_idx" RENAME TO "order_refunds_payment_idx";
    ALTER INDEX "public"."payment_refunds_status_idx" RENAME TO "order_refunds_status_idx";
    ALTER INDEX "public"."payment_refunds_cause_idx" RENAME TO "order_refunds_cause_idx";
    ALTER INDEX "public"."payment_refunds_provider_reference_idx" RENAME TO "order_refunds_provider_reference_idx";
    ALTER INDEX "public"."payment_refunds_requested_by_idx" RENAME TO "order_refunds_requested_by_idx";
    ALTER INDEX "public"."payment_refunds_outcome_idx" RENAME TO "order_refunds_outcome_idx";
    ALTER INDEX "public"."payment_refunds_recorded_by_idx" RENAME TO "order_refunds_recorded_by_idx";
    ALTER INDEX "public"."payment_refunds_updated_at_idx" RENAME TO "order_refunds_updated_at_idx";
    ALTER INDEX "public"."payment_refunds_created_at_idx" RENAME TO "order_refunds_created_at_idx";
    ALTER INDEX "public"."payload_locked_documents_rels_payment_attempts_id_idx" RENAME TO "payload_locked_documents_rels_legacy_payment_attempts_id_idx";
    ALTER INDEX "public"."payload_locked_documents_rels_payment_verifications_id_idx" RENAME TO "payload_locked_documents_rels_legacy_payment_verificatio_idx";
    ALTER INDEX "public"."payload_locked_documents_rels_payment_refunds_id_idx" RENAME TO "payload_locked_documents_rels_order_refunds_id_idx";
    ALTER TABLE "payload_locked_documents_rels" RENAME COLUMN "payment_attempts_id" TO "legacy_payment_attempts_id";
    ALTER TABLE "payload_locked_documents_rels" RENAME COLUMN "payment_verifications_id" TO "legacy_payment_verifications_id";
    ALTER TABLE "payload_locked_documents_rels" RENAME COLUMN "payment_refunds_id" TO "order_refunds_id";
  `);
}

export async function down({ db, }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "payload_locked_documents_rels" RENAME COLUMN "order_refunds_id" TO "payment_refunds_id";
    ALTER TABLE "payload_locked_documents_rels" RENAME COLUMN "legacy_payment_verifications_id" TO "payment_verifications_id";
    ALTER TABLE "payload_locked_documents_rels" RENAME COLUMN "legacy_payment_attempts_id" TO "payment_attempts_id";
    ALTER INDEX "public"."payload_locked_documents_rels_order_refunds_id_idx" RENAME TO "payload_locked_documents_rels_payment_refunds_id_idx";
    ALTER INDEX "public"."payload_locked_documents_rels_legacy_payment_verificatio_idx" RENAME TO "payload_locked_documents_rels_payment_verifications_id_idx";
    ALTER INDEX "public"."payload_locked_documents_rels_legacy_payment_attempts_id_idx" RENAME TO "payload_locked_documents_rels_payment_attempts_id_idx";
    ALTER INDEX "public"."order_refunds_created_at_idx" RENAME TO "payment_refunds_created_at_idx";
    ALTER INDEX "public"."order_refunds_updated_at_idx" RENAME TO "payment_refunds_updated_at_idx";
    ALTER INDEX "public"."order_refunds_recorded_by_idx" RENAME TO "payment_refunds_recorded_by_idx";
    ALTER INDEX "public"."order_refunds_outcome_idx" RENAME TO "payment_refunds_outcome_idx";
    ALTER INDEX "public"."order_refunds_requested_by_idx" RENAME TO "payment_refunds_requested_by_idx";
    ALTER INDEX "public"."order_refunds_provider_reference_idx" RENAME TO "payment_refunds_provider_reference_idx";
    ALTER INDEX "public"."order_refunds_cause_idx" RENAME TO "payment_refunds_cause_idx";
    ALTER INDEX "public"."order_refunds_status_idx" RENAME TO "payment_refunds_status_idx";
    ALTER INDEX "public"."order_refunds_payment_idx" RENAME TO "payment_refunds_payment_idx";
    ALTER INDEX "public"."legacy_payment_verifications_created_at_idx" RENAME TO "payment_verifications_created_at_idx";
    ALTER INDEX "public"."legacy_payment_verifications_updated_at_idx" RENAME TO "payment_verifications_updated_at_idx";
    ALTER INDEX "public"."legacy_payment_verifications_received_at_idx" RENAME TO "payment_verifications_received_at_idx";
    ALTER INDEX "public"."legacy_payment_verifications_provider_reference_idx" RENAME TO "payment_verifications_provider_reference_idx";
    ALTER INDEX "public"."legacy_payment_verifications_provider_idx" RENAME TO "payment_verifications_provider_idx";
    ALTER INDEX "public"."legacy_payment_verifications_attempt_idx" RENAME TO "payment_verifications_attempt_idx";
    ALTER INDEX "public"."legacy_payment_attempts_created_at_idx" RENAME TO "payment_attempts_created_at_idx";
    ALTER INDEX "public"."legacy_payment_attempts_updated_at_idx" RENAME TO "payment_attempts_updated_at_idx";
    ALTER INDEX "public"."legacy_payment_attempts_expires_at_idx" RENAME TO "payment_attempts_expires_at_idx";
    ALTER INDEX "public"."legacy_payment_attempts_verifying_until_idx" RENAME TO "payment_attempts_verifying_until_idx";
    ALTER INDEX "public"."legacy_payment_attempts_rejection_reason_idx" RENAME TO "payment_attempts_rejection_reason_idx";
    ALTER INDEX "public"."legacy_payment_attempts_status_idx" RENAME TO "payment_attempts_status_idx";
    ALTER INDEX "public"."legacy_payment_attempts_authority_idx" RENAME TO "payment_attempts_authority_idx";
    ALTER INDEX "public"."legacy_payment_attempts_provider_idx" RENAME TO "payment_attempts_provider_idx";
    ALTER INDEX "public"."legacy_payment_attempts_idempotency_key_idx" RENAME TO "payment_attempts_idempotency_key_idx";
    ALTER INDEX "public"."legacy_payment_attempts_payment_idx" RENAME TO "payment_attempts_payment_idx";
    ALTER TABLE "payload_locked_documents_rels" RENAME CONSTRAINT "payload_locked_documents_rels_order_refunds_fk" TO "payload_locked_documents_rels_payment_refunds_fk";
    ALTER TABLE "payload_locked_documents_rels" RENAME CONSTRAINT "payload_locked_documents_rels_legacy_payment_verification_fk" TO "payload_locked_documents_rels_payment_verifications_fk";
    ALTER TABLE "payload_locked_documents_rels" RENAME CONSTRAINT "payload_locked_documents_rels_legacy_payment_attempts_fk" TO "payload_locked_documents_rels_payment_attempts_fk";
    ALTER TABLE "order_refunds" RENAME CONSTRAINT "order_refunds_recorded_by_id_staff_id_fk" TO "payment_refunds_recorded_by_id_staff_id_fk";
    ALTER TABLE "order_refunds" RENAME CONSTRAINT "order_refunds_requested_by_id_staff_id_fk" TO "payment_refunds_requested_by_id_staff_id_fk";
    ALTER TABLE "order_refunds" RENAME CONSTRAINT "order_refunds_payment_id_payments_id_fk" TO "payment_refunds_payment_id_payments_id_fk";
    ALTER TABLE "legacy_payment_verifications" RENAME CONSTRAINT "legacy_payment_verifications_attempt_id_legacy_paym_cd0a7926_fk" TO "payment_verifications_attempt_id_payment_attempts_id_fk";
    ALTER TABLE "legacy_payment_attempts" RENAME CONSTRAINT "legacy_payment_attempts_payment_id_payments_id_fk" TO "payment_attempts_payment_id_payments_id_fk";
    ALTER TABLE "order_refunds" RENAME CONSTRAINT "order_refunds_pkey" TO "payment_refunds_pkey";
    ALTER TABLE "legacy_payment_verifications" RENAME CONSTRAINT "legacy_payment_verifications_pkey" TO "payment_verifications_pkey";
    ALTER TABLE "legacy_payment_attempts" RENAME CONSTRAINT "legacy_payment_attempts_pkey" TO "payment_attempts_pkey";
    ALTER TYPE "public"."enum_order_refunds_outcome" RENAME TO "enum_payment_refunds_outcome";
    ALTER TYPE "public"."enum_order_refunds_cause" RENAME TO "enum_payment_refunds_cause";
    ALTER TYPE "public"."enum_order_refunds_status" RENAME TO "enum_payment_refunds_status";
    ALTER TYPE "public"."enum_legacy_payment_verifications_outcome" RENAME TO "enum_payment_verifications_outcome";
    ALTER TYPE "public"."enum_legacy_payment_attempts_rejection_reason" RENAME TO "enum_payment_attempts_rejection_reason";
    ALTER TYPE "public"."enum_legacy_payment_attempts_status" RENAME TO "enum_payment_attempts_status";
    ALTER SEQUENCE "public"."order_refunds_id_seq" RENAME TO "payment_refunds_id_seq";
    ALTER SEQUENCE "public"."legacy_payment_verifications_id_seq" RENAME TO "payment_verifications_id_seq";
    ALTER SEQUENCE "public"."legacy_payment_attempts_id_seq" RENAME TO "payment_attempts_id_seq";
    ALTER TABLE "order_refunds" RENAME TO "payment_refunds";
    ALTER TABLE "legacy_payment_verifications" RENAME TO "payment_verifications";
    ALTER TABLE "legacy_payment_attempts" RENAME TO "payment_attempts";
  `);
}
