import { sql } from "@payloadcms/db-postgres";

import type { MigrateUpArgs } from "@payloadcms/db-postgres";

export async function up({ db, }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TYPE "public"."enum_notifications_type" AS ENUM(
      'order-placed',
      'payment-confirmed',
      'order-processing',
      'order-shipped',
      'order-delivered',
      'order-cancelled',
      'order-expired',
      'payment-late-confirmed'
    );
    CREATE TYPE "public"."enum_notification_deliveries_channel" AS ENUM('sms');
    CREATE TYPE "public"."enum_notification_deliveries_status" AS ENUM(
      'pending', 'processing', 'sent', 'failed'
    );

    ALTER TYPE "public"."enum_payload_jobs_task_slug"
      ADD VALUE IF NOT EXISTS 'projectNotifications';
    ALTER TYPE "public"."enum_payload_jobs_task_slug"
      ADD VALUE IF NOT EXISTS 'deliverNotificationsSms';
    ALTER TYPE "public"."enum_payload_jobs_log_task_slug"
      ADD VALUE IF NOT EXISTS 'projectNotifications';
    ALTER TYPE "public"."enum_payload_jobs_log_task_slug"
      ADD VALUE IF NOT EXISTS 'deliverNotificationsSms';

    CREATE TABLE "notifications" (
      "id" serial PRIMARY KEY NOT NULL,
      "customer_id" integer NOT NULL,
      "order_id" integer,
      "type" "enum_notifications_type" NOT NULL,
      "title" varchar NOT NULL,
      "body" varchar NOT NULL,
      "action_url" varchar,
      "event_key" varchar NOT NULL,
      "read_at" timestamp(3) with time zone,
      "metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
    CREATE TABLE "notification_deliveries" (
      "id" serial PRIMARY KEY NOT NULL,
      "notification_id" integer NOT NULL,
      "channel" "enum_notification_deliveries_channel" DEFAULT 'sms' NOT NULL,
      "recipient" varchar NOT NULL,
      "provider" varchar NOT NULL,
      "status" "enum_notification_deliveries_status" DEFAULT 'pending' NOT NULL,
      "idempotency_key" varchar NOT NULL,
      "attempts" numeric DEFAULT 0 NOT NULL,
      "claimed_at" timestamp(3) with time zone,
      "claimed_by" varchar,
      "next_attempt_at" timestamp(3) with time zone,
      "provider_reference" varchar,
      "last_error" varchar,
      "sent_at" timestamp(3) with time zone,
      "failed_at" timestamp(3) with time zone,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    ALTER TABLE "notifications"
      ADD CONSTRAINT "notifications_customer_id_customers_id_fk"
        FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE restrict,
      ADD CONSTRAINT "notifications_order_id_orders_id_fk"
        FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE restrict;
    ALTER TABLE "notification_deliveries"
      ADD CONSTRAINT "notification_deliveries_notification_id_notifications_id_fk"
        FOREIGN KEY ("notification_id") REFERENCES "public"."notifications"("id") ON DELETE restrict,
      ADD CONSTRAINT "notification_deliveries_attempts_check"
        CHECK (attempts >= 0 AND attempts = trunc(attempts)),
      ADD CONSTRAINT "notification_deliveries_recipient_e164_check"
        CHECK (recipient ~ '^[+]989[0-9]{9}$');

    CREATE INDEX "notifications_customer_idx" ON "notifications" ("customer_id");
    CREATE INDEX "notifications_order_idx" ON "notifications" ("order_id");
    CREATE INDEX "notifications_type_idx" ON "notifications" ("type");
    CREATE INDEX "notifications_read_at_idx" ON "notifications" ("read_at");
    CREATE INDEX "notifications_updated_at_idx" ON "notifications" ("updated_at");
    CREATE INDEX "notifications_created_at_idx" ON "notifications" ("created_at");
    CREATE UNIQUE INDEX "notifications_event_key_idx" ON "notifications" ("event_key");
    CREATE INDEX "notification_deliveries_notification_idx"
      ON "notification_deliveries" ("notification_id");
    CREATE INDEX "notification_deliveries_channel_idx"
      ON "notification_deliveries" ("channel");
    CREATE INDEX "notification_deliveries_recipient_idx"
      ON "notification_deliveries" ("recipient");
    CREATE INDEX "notification_deliveries_provider_idx"
      ON "notification_deliveries" ("provider");
    CREATE INDEX "notification_deliveries_status_idx" ON "notification_deliveries" ("status");
    CREATE INDEX "notification_deliveries_claimed_at_idx"
      ON "notification_deliveries" ("claimed_at");
    CREATE INDEX "notification_deliveries_next_attempt_at_idx"
      ON "notification_deliveries" ("next_attempt_at");
    CREATE INDEX "notification_deliveries_provider_reference_idx"
      ON "notification_deliveries" ("provider_reference");
    CREATE INDEX "notification_deliveries_sent_at_idx"
      ON "notification_deliveries" ("sent_at");
    CREATE INDEX "notification_deliveries_failed_at_idx"
      ON "notification_deliveries" ("failed_at");
    CREATE INDEX "notification_deliveries_updated_at_idx"
      ON "notification_deliveries" ("updated_at");
    CREATE INDEX "notification_deliveries_created_at_idx"
      ON "notification_deliveries" ("created_at");
    CREATE UNIQUE INDEX "notification_deliveries_idempotency_key_idx"
      ON "notification_deliveries" ("idempotency_key");
    CREATE INDEX "notification_deliveries_claimable_idx"
      ON "notification_deliveries" ("next_attempt_at", "created_at")
      WHERE status IN ('pending', 'processing');

    ALTER TABLE "payload_locked_documents_rels"
      ADD COLUMN "notifications_id" integer,
      ADD COLUMN "notification_deliveries_id" integer;
    ALTER TABLE "payload_locked_documents_rels"
      ADD CONSTRAINT "payload_locked_documents_rels_notifications_fk"
        FOREIGN KEY ("notifications_id") REFERENCES "public"."notifications"("id") ON DELETE cascade,
      ADD CONSTRAINT "payload_locked_documents_rels_notification_deliveries_fk"
        FOREIGN KEY ("notification_deliveries_id")
        REFERENCES "public"."notification_deliveries"("id") ON DELETE cascade;
    CREATE INDEX "payload_locked_documents_rels_notifications_id_idx"
      ON "payload_locked_documents_rels" ("notifications_id");
    CREATE INDEX "payload_locked_documents_rels_notification_deliveries_id_idx"
      ON "payload_locked_documents_rels" ("notification_deliveries_id");
  `);
}

export async function down(): Promise<void> {
  throw new Error("Notifications migration has no destructive down migration.");
}
