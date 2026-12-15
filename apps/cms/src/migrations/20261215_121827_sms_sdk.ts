import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_sms_providers_type" AS ENUM('kavenegar', 'mock');
  CREATE TYPE "public"."enum_sms_messages_mode" AS ENUM('queued', 'immediate');
  CREATE TYPE "public"."enum_sms_messages_status" AS ENUM('queued', 'claimed', 'sent', 'failed');
  CREATE TABLE "sms_dispatch_keys" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"message_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "sms_providers" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"type" "enum_sms_providers_type" NOT NULL,
  	"title" varchar NOT NULL,
  	"sender" varchar,
  	"is_active" boolean DEFAULT false,
  	"sealed_credentials" varchar,
  	"has_credentials" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "sms_messages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"template" varchar NOT NULL,
  	"receptor" varchar NOT NULL,
  	"tokens" jsonb,
  	"sensitive" boolean DEFAULT false,
  	"mode" "enum_sms_messages_mode" DEFAULT 'queued' NOT NULL,
  	"status" "enum_sms_messages_status" DEFAULT 'queued' NOT NULL,
  	"tries" numeric DEFAULT 0 NOT NULL,
  	"held_tries" numeric DEFAULT 0 NOT NULL,
  	"claims" numeric DEFAULT 0 NOT NULL,
  	"next_attempt_at" timestamp(3) with time zone,
  	"claimed_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone,
  	"provider_id" integer,
  	"provider_type" varchar,
  	"provider_message_id" varchar,
  	"sent_at" timestamp(3) with time zone,
  	"last_error" varchar,
  	"provider_data" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "sms_dispatch_keys_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "sms_providers_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "sms_messages_id" integer;
  ALTER TABLE "sms_dispatch_keys" ADD CONSTRAINT "sms_dispatch_keys_message_id_sms_messages_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."sms_messages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sms_messages" ADD CONSTRAINT "sms_messages_provider_id_sms_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."sms_providers"("id") ON DELETE set null ON UPDATE no action;
  CREATE UNIQUE INDEX "sms_dispatch_keys_key_idx" ON "sms_dispatch_keys" USING btree ("key");
  CREATE INDEX "sms_dispatch_keys_message_idx" ON "sms_dispatch_keys" USING btree ("message_id");
  CREATE INDEX "sms_dispatch_keys_updated_at_idx" ON "sms_dispatch_keys" USING btree ("updated_at");
  CREATE INDEX "sms_dispatch_keys_created_at_idx" ON "sms_dispatch_keys" USING btree ("created_at");
  CREATE INDEX "sms_providers_type_idx" ON "sms_providers" USING btree ("type");
  CREATE INDEX "sms_providers_is_active_idx" ON "sms_providers" USING btree ("is_active");
  CREATE INDEX "sms_providers_updated_at_idx" ON "sms_providers" USING btree ("updated_at");
  CREATE INDEX "sms_providers_created_at_idx" ON "sms_providers" USING btree ("created_at");
  CREATE INDEX "sms_messages_template_idx" ON "sms_messages" USING btree ("template");
  CREATE INDEX "sms_messages_receptor_idx" ON "sms_messages" USING btree ("receptor");
  CREATE INDEX "sms_messages_status_idx" ON "sms_messages" USING btree ("status");
  CREATE INDEX "sms_messages_next_attempt_at_idx" ON "sms_messages" USING btree ("next_attempt_at");
  CREATE INDEX "sms_messages_claimed_at_idx" ON "sms_messages" USING btree ("claimed_at");
  CREATE INDEX "sms_messages_expires_at_idx" ON "sms_messages" USING btree ("expires_at");
  CREATE INDEX "sms_messages_provider_idx" ON "sms_messages" USING btree ("provider_id");
  CREATE INDEX "sms_messages_updated_at_idx" ON "sms_messages" USING btree ("updated_at");
  CREATE INDEX "sms_messages_created_at_idx" ON "sms_messages" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_sms_dispatch_keys_fk" FOREIGN KEY ("sms_dispatch_keys_id") REFERENCES "public"."sms_dispatch_keys"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_sms_providers_fk" FOREIGN KEY ("sms_providers_id") REFERENCES "public"."sms_providers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_sms_messages_fk" FOREIGN KEY ("sms_messages_id") REFERENCES "public"."sms_messages"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_sms_dispatch_keys_id_idx" ON "payload_locked_documents_rels" USING btree ("sms_dispatch_keys_id");
  CREATE INDEX "payload_locked_documents_rels_sms_providers_id_idx" ON "payload_locked_documents_rels" USING btree ("sms_providers_id");
  CREATE INDEX "payload_locked_documents_rels_sms_messages_id_idx" ON "payload_locked_documents_rels" USING btree ("sms_messages_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "sms_dispatch_keys" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "sms_providers" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "sms_messages" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "sms_dispatch_keys" CASCADE;
  DROP TABLE "sms_providers" CASCADE;
  DROP TABLE "sms_messages" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_sms_dispatch_keys_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_sms_providers_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_sms_messages_fk";
  
  DROP INDEX "payload_locked_documents_rels_sms_dispatch_keys_id_idx";
  DROP INDEX "payload_locked_documents_rels_sms_providers_id_idx";
  DROP INDEX "payload_locked_documents_rels_sms_messages_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "sms_dispatch_keys_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "sms_providers_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "sms_messages_id";
  DROP TYPE "public"."enum_sms_providers_type";
  DROP TYPE "public"."enum_sms_messages_mode";
  DROP TYPE "public"."enum_sms_messages_status";`)
}
