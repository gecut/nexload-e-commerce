import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_payment_settlements_kind" AS ENUM('paid', 'late', 'mismatch');
  CREATE TYPE "public"."enum_payment_methods_type" AS ENUM('zibal', 'mock');
  CREATE TYPE "public"."enum_payment_methods_min_amount_unit" AS ENUM('IRR', 'IRT');
  CREATE TYPE "public"."enum_payment_methods_max_amount_unit" AS ENUM('IRR', 'IRT');
  CREATE TYPE "public"."enum_payment_methods_mode" AS ENUM('sandbox', 'live');
  CREATE TYPE "public"."enum_payment_invoices_items_unit_price_unit" AS ENUM('IRR', 'IRT');
  CREATE TYPE "public"."enum_payment_invoices_amount_unit" AS ENUM('IRR', 'IRT');
  CREATE TYPE "public"."enum_payment_invoices_status" AS ENUM('open', 'awaiting-review', 'paid', 'partially-refunded', 'refunded', 'cancelled');
  CREATE TYPE "public"."enum_payment_invoices_paid_amount_unit" AS ENUM('IRR', 'IRT');
  CREATE TYPE "public"."enum_payment_invoices_refunded_amount_unit" AS ENUM('IRR', 'IRT');
  CREATE TYPE "public"."enum_payment_invoices_delivery_status" AS ENUM('not-required', 'pending', 'queued', 'delivered', 'failed');
  CREATE TYPE "public"."enum_payment_attempts_base_amount_unit" AS ENUM('IRR', 'IRT');
  CREATE TYPE "public"."enum_payment_attempts_adjustment_amount_unit" AS ENUM('IRR', 'IRT');
  CREATE TYPE "public"."enum_payment_attempts_payable_amount_unit" AS ENUM('IRR', 'IRT');
  CREATE TYPE "public"."enum_payment_attempts_status" AS ENUM('created', 'redirected', 'verifying', 'paid', 'failed', 'cancelled', 'expired', 'awaiting-review', 'rejected');
  CREATE TYPE "public"."enum_payment_verifications_outcome" AS ENUM('succeeded', 'failed');
  CREATE TYPE "public"."enum_payment_verifications_verified_amount_unit" AS ENUM('IRR', 'IRT');
  CREATE TYPE "public"."enum_payment_refunds_amount_unit" AS ENUM('IRR', 'IRT');
  CREATE TYPE "public"."enum_payment_refunds_base_amount_unit" AS ENUM('IRR', 'IRT');
  CREATE TYPE "public"."enum_payment_refunds_kind" AS ENUM('manual', 'provider');
  CREATE TYPE "public"."enum_payment_refunds_status" AS ENUM('recorded', 'queued', 'succeeded', 'failed');
  CREATE TYPE "public"."enum_payment_tasks_kind" AS ENUM('deliver', 'cancel', 'update');
  CREATE TYPE "public"."enum_payment_tasks_status" AS ENUM('queued', 'claimed', 'succeeded', 'failed');
  CREATE TYPE "public"."enum_payment_events_name" AS ENUM('onInvoicePaid', 'onInvoicePaidLate', 'onInvoiceRefunded', 'onInvoicePartiallyRefunded', 'onInvoiceDelivered', 'onAttemptFailed', 'onCardToCardSubmitted', 'onCardToCardRejected', 'onCardToCardReviewOverdue', 'onTaskFailed');
  ALTER TYPE "public"."enum_payload_jobs_log_task_slug" ADD VALUE 'payment-redispatch-events' BEFORE 'schedulePublish';
  ALTER TYPE "public"."enum_payload_jobs_log_task_slug" ADD VALUE 'payment-card-review-overdue' BEFORE 'schedulePublish';
  ALTER TYPE "public"."enum_payload_jobs_task_slug" ADD VALUE 'payment-redispatch-events' BEFORE 'schedulePublish';
  ALTER TYPE "public"."enum_payload_jobs_task_slug" ADD VALUE 'payment-card-review-overdue' BEFORE 'schedulePublish';
  CREATE TABLE "payment_settlements" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"attempt" varchar NOT NULL,
  	"invoice_id" integer NOT NULL,
  	"payment_id" integer NOT NULL,
  	"kind" "enum_payment_settlements_kind" NOT NULL,
  	"amount" numeric NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payment_methods_cards" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"number" varchar,
  	"holder_name" varchar,
  	"bank_name" varchar,
  	"is_enabled" boolean DEFAULT true
  );
  
  CREATE TABLE "payment_methods" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"type" "enum_payment_methods_type" NOT NULL,
  	"title" varchar NOT NULL,
  	"logo" varchar,
  	"sort_order" numeric DEFAULT 0,
  	"is_enabled" boolean DEFAULT false,
  	"adjustment_percent" numeric DEFAULT 0 NOT NULL,
  	"min_amount_amount" numeric,
  	"min_amount_unit" "enum_payment_methods_min_amount_unit",
  	"max_amount_amount" numeric,
  	"max_amount_unit" "enum_payment_methods_max_amount_unit",
  	"mode" "enum_payment_methods_mode" DEFAULT 'sandbox' NOT NULL,
  	"sealed_credentials" varchar,
  	"has_credentials" boolean DEFAULT false,
  	"review_deadline_hours" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payment_invoices_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"item_id" varchar NOT NULL,
  	"title" varchar NOT NULL,
  	"quantity" numeric NOT NULL,
  	"unit_price_amount" numeric NOT NULL,
  	"unit_price_unit" "enum_payment_invoices_items_unit_price_unit" NOT NULL
  );
  
  CREATE TABLE "payment_invoices" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"ref_type" varchar NOT NULL,
  	"ref_ref_id" varchar NOT NULL,
  	"owner_id" integer NOT NULL,
  	"amount_amount" numeric NOT NULL,
  	"amount_unit" "enum_payment_invoices_amount_unit" NOT NULL,
  	"status" "enum_payment_invoices_status" DEFAULT 'open' NOT NULL,
  	"paid_attempt_id" integer,
  	"paid_at" timestamp(3) with time zone,
  	"paid_amount_amount" numeric,
  	"paid_amount_unit" "enum_payment_invoices_paid_amount_unit",
  	"refunded_amount_amount" numeric,
  	"refunded_amount_unit" "enum_payment_invoices_refunded_amount_unit",
  	"expires_at" timestamp(3) with time zone,
  	"delivery_status" "enum_payment_invoices_delivery_status" DEFAULT 'not-required' NOT NULL,
  	"delivery_delivered_at" timestamp(3) with time zone,
  	"delivery_invoice_number" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payment_attempts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"invoice_id" integer NOT NULL,
  	"method_id" integer,
  	"method_snapshot_type" varchar NOT NULL,
  	"method_snapshot_title" varchar NOT NULL,
  	"method_snapshot_adjustment_percent" numeric NOT NULL,
  	"base_amount_amount" numeric NOT NULL,
  	"base_amount_unit" "enum_payment_attempts_base_amount_unit" NOT NULL,
  	"adjustment_amount_amount" numeric NOT NULL,
  	"adjustment_amount_unit" "enum_payment_attempts_adjustment_amount_unit" NOT NULL,
  	"payable_amount_amount" numeric NOT NULL,
  	"payable_amount_unit" "enum_payment_attempts_payable_amount_unit" NOT NULL,
  	"idempotency_key" varchar NOT NULL,
  	"idempotency_scope" varchar NOT NULL,
  	"authority" varchar,
  	"authority_key" varchar,
  	"redirect" jsonb,
  	"provider_ref" jsonb,
  	"status" "enum_payment_attempts_status" DEFAULT 'created' NOT NULL,
  	"failure_code" varchar,
  	"expires_at" timestamp(3) with time zone NOT NULL,
  	"destination_card_number" varchar,
  	"destination_card_holder_name" varchar,
  	"destination_card_bank_name" varchar,
  	"tracking_code" varchar,
  	"payer_card_last4" varchar,
  	"paid_at_claimed" timestamp(3) with time zone,
  	"submitted_at" timestamp(3) with time zone,
  	"overdue_notified_at" timestamp(3) with time zone,
  	"reviewed_by_id" integer,
  	"reviewed_at" timestamp(3) with time zone,
  	"reject_reason" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payment_verifications" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"attempt_id" integer NOT NULL,
  	"provider" varchar NOT NULL,
  	"authority" varchar,
  	"outcome" "enum_payment_verifications_outcome" NOT NULL,
  	"verified_amount_amount" numeric,
  	"verified_amount_unit" "enum_payment_verifications_verified_amount_unit",
  	"ref_number" varchar,
  	"card_masked" varchar,
  	"received_at" timestamp(3) with time zone NOT NULL,
  	"provider_data" jsonb,
  	"success_key" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payment_refunds" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"invoice_id" integer NOT NULL,
  	"attempt_id" integer NOT NULL,
  	"amount_amount" numeric NOT NULL,
  	"amount_unit" "enum_payment_refunds_amount_unit" NOT NULL,
  	"base_amount_amount" numeric NOT NULL,
  	"base_amount_unit" "enum_payment_refunds_base_amount_unit" NOT NULL,
  	"reason" varchar,
  	"kind" "enum_payment_refunds_kind" NOT NULL,
  	"status" "enum_payment_refunds_status" DEFAULT 'recorded' NOT NULL,
  	"recorded_by_id" integer,
  	"items" jsonb,
  	"provider_data" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payment_tasks" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"kind" "enum_payment_tasks_kind" NOT NULL,
  	"attempt_id" integer NOT NULL,
  	"payload" jsonb,
  	"status" "enum_payment_tasks_status" DEFAULT 'queued' NOT NULL,
  	"claimed_at" timestamp(3) with time zone,
  	"run_after" timestamp(3) with time zone,
  	"tries" numeric DEFAULT 0 NOT NULL,
  	"last_error" varchar,
  	"result" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payment_events" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" "enum_payment_events_name" NOT NULL,
  	"invoice_id" integer,
  	"payload" jsonb,
  	"dispatched_at" timestamp(3) with time zone,
  	"tries" numeric DEFAULT 0 NOT NULL,
  	"last_error" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payments" ADD COLUMN "invoice_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "payment_settlements_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "payment_methods_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "payment_invoices_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "payment_attempts_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "payment_verifications_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "payment_refunds_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "payment_tasks_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "payment_events_id" integer;
  ALTER TABLE "payment_settlements" ADD CONSTRAINT "payment_settlements_invoice_id_payment_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."payment_invoices"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payment_settlements" ADD CONSTRAINT "payment_settlements_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payment_methods_cards" ADD CONSTRAINT "payment_methods_cards_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."payment_methods"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payment_invoices_items" ADD CONSTRAINT "payment_invoices_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."payment_invoices"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payment_invoices" ADD CONSTRAINT "payment_invoices_owner_id_customers_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payment_invoices" ADD CONSTRAINT "payment_invoices_paid_attempt_id_payment_attempts_id_fk" FOREIGN KEY ("paid_attempt_id") REFERENCES "public"."payment_attempts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payment_attempts" ADD CONSTRAINT "payment_attempts_invoice_id_payment_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."payment_invoices"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payment_attempts" ADD CONSTRAINT "payment_attempts_method_id_payment_methods_id_fk" FOREIGN KEY ("method_id") REFERENCES "public"."payment_methods"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payment_attempts" ADD CONSTRAINT "payment_attempts_reviewed_by_id_staff_id_fk" FOREIGN KEY ("reviewed_by_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payment_verifications" ADD CONSTRAINT "payment_verifications_attempt_id_payment_attempts_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."payment_attempts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payment_refunds" ADD CONSTRAINT "payment_refunds_invoice_id_payment_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."payment_invoices"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payment_refunds" ADD CONSTRAINT "payment_refunds_attempt_id_payment_attempts_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."payment_attempts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payment_refunds" ADD CONSTRAINT "payment_refunds_recorded_by_id_staff_id_fk" FOREIGN KEY ("recorded_by_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payment_tasks" ADD CONSTRAINT "payment_tasks_attempt_id_payment_attempts_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."payment_attempts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payment_events" ADD CONSTRAINT "payment_events_invoice_id_payment_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."payment_invoices"("id") ON DELETE set null ON UPDATE no action;
  CREATE UNIQUE INDEX "payment_settlements_attempt_idx" ON "payment_settlements" USING btree ("attempt");
  CREATE INDEX "payment_settlements_invoice_idx" ON "payment_settlements" USING btree ("invoice_id");
  CREATE INDEX "payment_settlements_payment_idx" ON "payment_settlements" USING btree ("payment_id");
  CREATE INDEX "payment_settlements_kind_idx" ON "payment_settlements" USING btree ("kind");
  CREATE INDEX "payment_settlements_updated_at_idx" ON "payment_settlements" USING btree ("updated_at");
  CREATE INDEX "payment_settlements_created_at_idx" ON "payment_settlements" USING btree ("created_at");
  CREATE INDEX "payment_methods_cards_order_idx" ON "payment_methods_cards" USING btree ("_order");
  CREATE INDEX "payment_methods_cards_parent_id_idx" ON "payment_methods_cards" USING btree ("_parent_id");
  CREATE INDEX "payment_methods_type_idx" ON "payment_methods" USING btree ("type");
  CREATE INDEX "payment_methods_sort_order_idx" ON "payment_methods" USING btree ("sort_order");
  CREATE INDEX "payment_methods_is_enabled_idx" ON "payment_methods" USING btree ("is_enabled");
  CREATE INDEX "payment_methods_updated_at_idx" ON "payment_methods" USING btree ("updated_at");
  CREATE INDEX "payment_methods_created_at_idx" ON "payment_methods" USING btree ("created_at");
  CREATE INDEX "payment_invoices_items_order_idx" ON "payment_invoices_items" USING btree ("_order");
  CREATE INDEX "payment_invoices_items_parent_id_idx" ON "payment_invoices_items" USING btree ("_parent_id");
  CREATE INDEX "payment_invoices_ref_ref_type_idx" ON "payment_invoices" USING btree ("ref_type");
  CREATE INDEX "payment_invoices_ref_ref_ref_id_idx" ON "payment_invoices" USING btree ("ref_ref_id");
  CREATE INDEX "payment_invoices_owner_idx" ON "payment_invoices" USING btree ("owner_id");
  CREATE INDEX "payment_invoices_status_idx" ON "payment_invoices" USING btree ("status");
  CREATE INDEX "payment_invoices_paid_attempt_idx" ON "payment_invoices" USING btree ("paid_attempt_id");
  CREATE INDEX "payment_invoices_delivery_delivery_status_idx" ON "payment_invoices" USING btree ("delivery_status");
  CREATE INDEX "payment_invoices_updated_at_idx" ON "payment_invoices" USING btree ("updated_at");
  CREATE INDEX "payment_invoices_created_at_idx" ON "payment_invoices" USING btree ("created_at");
  CREATE INDEX "payment_attempts_invoice_idx" ON "payment_attempts" USING btree ("invoice_id");
  CREATE INDEX "payment_attempts_method_idx" ON "payment_attempts" USING btree ("method_id");
  CREATE UNIQUE INDEX "payment_attempts_idempotency_scope_idx" ON "payment_attempts" USING btree ("idempotency_scope");
  CREATE INDEX "payment_attempts_authority_idx" ON "payment_attempts" USING btree ("authority");
  CREATE UNIQUE INDEX "payment_attempts_authority_key_idx" ON "payment_attempts" USING btree ("authority_key");
  CREATE INDEX "payment_attempts_status_idx" ON "payment_attempts" USING btree ("status");
  CREATE INDEX "payment_attempts_expires_at_idx" ON "payment_attempts" USING btree ("expires_at");
  CREATE INDEX "payment_attempts_reviewed_by_idx" ON "payment_attempts" USING btree ("reviewed_by_id");
  CREATE INDEX "payment_attempts_updated_at_idx" ON "payment_attempts" USING btree ("updated_at");
  CREATE INDEX "payment_attempts_created_at_idx" ON "payment_attempts" USING btree ("created_at");
  CREATE INDEX "payment_verifications_attempt_idx" ON "payment_verifications" USING btree ("attempt_id");
  CREATE INDEX "payment_verifications_authority_idx" ON "payment_verifications" USING btree ("authority");
  CREATE UNIQUE INDEX "payment_verifications_success_key_idx" ON "payment_verifications" USING btree ("success_key");
  CREATE INDEX "payment_verifications_updated_at_idx" ON "payment_verifications" USING btree ("updated_at");
  CREATE INDEX "payment_verifications_created_at_idx" ON "payment_verifications" USING btree ("created_at");
  CREATE INDEX "payment_refunds_invoice_idx" ON "payment_refunds" USING btree ("invoice_id");
  CREATE INDEX "payment_refunds_attempt_idx" ON "payment_refunds" USING btree ("attempt_id");
  CREATE INDEX "payment_refunds_status_idx" ON "payment_refunds" USING btree ("status");
  CREATE INDEX "payment_refunds_recorded_by_idx" ON "payment_refunds" USING btree ("recorded_by_id");
  CREATE INDEX "payment_refunds_updated_at_idx" ON "payment_refunds" USING btree ("updated_at");
  CREATE INDEX "payment_refunds_created_at_idx" ON "payment_refunds" USING btree ("created_at");
  CREATE INDEX "payment_tasks_attempt_idx" ON "payment_tasks" USING btree ("attempt_id");
  CREATE INDEX "payment_tasks_status_idx" ON "payment_tasks" USING btree ("status");
  CREATE INDEX "payment_tasks_claimed_at_idx" ON "payment_tasks" USING btree ("claimed_at");
  CREATE INDEX "payment_tasks_run_after_idx" ON "payment_tasks" USING btree ("run_after");
  CREATE INDEX "payment_tasks_updated_at_idx" ON "payment_tasks" USING btree ("updated_at");
  CREATE INDEX "payment_tasks_created_at_idx" ON "payment_tasks" USING btree ("created_at");
  CREATE INDEX "payment_events_name_idx" ON "payment_events" USING btree ("name");
  CREATE INDEX "payment_events_invoice_idx" ON "payment_events" USING btree ("invoice_id");
  CREATE INDEX "payment_events_dispatched_at_idx" ON "payment_events" USING btree ("dispatched_at");
  CREATE INDEX "payment_events_updated_at_idx" ON "payment_events" USING btree ("updated_at");
  CREATE INDEX "payment_events_created_at_idx" ON "payment_events" USING btree ("created_at");
  ALTER TABLE "payments" ADD CONSTRAINT "payments_invoice_id_payment_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."payment_invoices"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payment_settlements_fk" FOREIGN KEY ("payment_settlements_id") REFERENCES "public"."payment_settlements"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payment_methods_fk" FOREIGN KEY ("payment_methods_id") REFERENCES "public"."payment_methods"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payment_invoices_fk" FOREIGN KEY ("payment_invoices_id") REFERENCES "public"."payment_invoices"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payment_attempts_fk" FOREIGN KEY ("payment_attempts_id") REFERENCES "public"."payment_attempts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payment_verifications_fk" FOREIGN KEY ("payment_verifications_id") REFERENCES "public"."payment_verifications"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payment_refunds_fk" FOREIGN KEY ("payment_refunds_id") REFERENCES "public"."payment_refunds"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payment_tasks_fk" FOREIGN KEY ("payment_tasks_id") REFERENCES "public"."payment_tasks"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payment_events_fk" FOREIGN KEY ("payment_events_id") REFERENCES "public"."payment_events"("id") ON DELETE cascade ON UPDATE no action;
  CREATE UNIQUE INDEX "payments_invoice_idx" ON "payments" USING btree ("invoice_id");
  CREATE INDEX "payload_locked_documents_rels_payment_settlements_id_idx" ON "payload_locked_documents_rels" USING btree ("payment_settlements_id");
  CREATE INDEX "payload_locked_documents_rels_payment_methods_id_idx" ON "payload_locked_documents_rels" USING btree ("payment_methods_id");
  CREATE INDEX "payload_locked_documents_rels_payment_invoices_id_idx" ON "payload_locked_documents_rels" USING btree ("payment_invoices_id");
  CREATE INDEX "payload_locked_documents_rels_payment_attempts_id_idx" ON "payload_locked_documents_rels" USING btree ("payment_attempts_id");
  CREATE INDEX "payload_locked_documents_rels_payment_verifications_id_idx" ON "payload_locked_documents_rels" USING btree ("payment_verifications_id");
  CREATE INDEX "payload_locked_documents_rels_payment_refunds_id_idx" ON "payload_locked_documents_rels" USING btree ("payment_refunds_id");
  CREATE INDEX "payload_locked_documents_rels_payment_tasks_id_idx" ON "payload_locked_documents_rels" USING btree ("payment_tasks_id");
  CREATE INDEX "payload_locked_documents_rels_payment_events_id_idx" ON "payload_locked_documents_rels" USING btree ("payment_events_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payment_settlements" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payment_methods_cards" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payment_methods" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payment_invoices_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payment_invoices" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payment_attempts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payment_verifications" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payment_refunds" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payment_tasks" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payment_events" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "payment_settlements" CASCADE;
  DROP TABLE "payment_methods_cards" CASCADE;
  DROP TABLE "payment_methods" CASCADE;
  DROP TABLE "payment_invoices_items" CASCADE;
  DROP TABLE "payment_invoices" CASCADE;
  DROP TABLE "payment_attempts" CASCADE;
  DROP TABLE "payment_verifications" CASCADE;
  DROP TABLE "payment_refunds" CASCADE;
  DROP TABLE "payment_tasks" CASCADE;
  DROP TABLE "payment_events" CASCADE;
  ALTER TABLE "payments" DROP CONSTRAINT "payments_invoice_id_payment_invoices_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_payment_settlements_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_payment_methods_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_payment_invoices_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_payment_attempts_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_payment_verifications_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_payment_refunds_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_payment_tasks_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_payment_events_fk";
  
  ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DROP TYPE "public"."enum_payload_jobs_log_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_log_task_slug" AS ENUM('inline', 'expirePendingOrders', 'expireCustomOrderDeposits', 'projectNotifications', 'deliverNotificationsSms', 'smsHealth', 'schedulePublish');
  ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_log_task_slug" USING "task_slug"::"public"."enum_payload_jobs_log_task_slug";
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DROP TYPE "public"."enum_payload_jobs_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_task_slug" AS ENUM('inline', 'expirePendingOrders', 'expireCustomOrderDeposits', 'projectNotifications', 'deliverNotificationsSms', 'smsHealth', 'schedulePublish');
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_task_slug" USING "task_slug"::"public"."enum_payload_jobs_task_slug";
  DROP INDEX "payments_invoice_idx";
  DROP INDEX "payload_locked_documents_rels_payment_settlements_id_idx";
  DROP INDEX "payload_locked_documents_rels_payment_methods_id_idx";
  DROP INDEX "payload_locked_documents_rels_payment_invoices_id_idx";
  DROP INDEX "payload_locked_documents_rels_payment_attempts_id_idx";
  DROP INDEX "payload_locked_documents_rels_payment_verifications_id_idx";
  DROP INDEX "payload_locked_documents_rels_payment_refunds_id_idx";
  DROP INDEX "payload_locked_documents_rels_payment_tasks_id_idx";
  DROP INDEX "payload_locked_documents_rels_payment_events_id_idx";
  ALTER TABLE "payments" DROP COLUMN "invoice_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "payment_settlements_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "payment_methods_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "payment_invoices_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "payment_attempts_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "payment_verifications_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "payment_refunds_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "payment_tasks_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "payment_events_id";
  DROP TYPE "public"."enum_payment_settlements_kind";
  DROP TYPE "public"."enum_payment_methods_type";
  DROP TYPE "public"."enum_payment_methods_min_amount_unit";
  DROP TYPE "public"."enum_payment_methods_max_amount_unit";
  DROP TYPE "public"."enum_payment_methods_mode";
  DROP TYPE "public"."enum_payment_invoices_items_unit_price_unit";
  DROP TYPE "public"."enum_payment_invoices_amount_unit";
  DROP TYPE "public"."enum_payment_invoices_status";
  DROP TYPE "public"."enum_payment_invoices_paid_amount_unit";
  DROP TYPE "public"."enum_payment_invoices_refunded_amount_unit";
  DROP TYPE "public"."enum_payment_invoices_delivery_status";
  DROP TYPE "public"."enum_payment_attempts_base_amount_unit";
  DROP TYPE "public"."enum_payment_attempts_adjustment_amount_unit";
  DROP TYPE "public"."enum_payment_attempts_payable_amount_unit";
  DROP TYPE "public"."enum_payment_attempts_status";
  DROP TYPE "public"."enum_payment_verifications_outcome";
  DROP TYPE "public"."enum_payment_verifications_verified_amount_unit";
  DROP TYPE "public"."enum_payment_refunds_amount_unit";
  DROP TYPE "public"."enum_payment_refunds_base_amount_unit";
  DROP TYPE "public"."enum_payment_refunds_kind";
  DROP TYPE "public"."enum_payment_refunds_status";
  DROP TYPE "public"."enum_payment_tasks_kind";
  DROP TYPE "public"."enum_payment_tasks_status";
  DROP TYPE "public"."enum_payment_events_name";`)
}
