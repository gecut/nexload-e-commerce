import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Adds YouTube and X as contact channel kinds, after LinkedIn.
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_contact_channels_channels_kind" ADD VALUE 'youtube' BEFORE 'phone';
  ALTER TYPE "public"."enum_contact_channels_channels_kind" ADD VALUE 'x' BEFORE 'phone';`)
}

// Lossy: YouTube and X rows are deleted, because the old enum cannot hold them.
export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DELETE FROM "contact_channels_channels" WHERE "kind" IN ('youtube', 'x');
  ALTER TABLE "contact_channels_channels" ALTER COLUMN "kind" SET DATA TYPE text;
  DROP TYPE "public"."enum_contact_channels_channels_kind";
  CREATE TYPE "public"."enum_contact_channels_channels_kind" AS ENUM('instagram', 'telegram', 'whatsapp', 'eitaa', 'bale', 'rubika', 'soroush', 'aparat', 'linkedin', 'phone', 'email');
  ALTER TABLE "contact_channels_channels" ALTER COLUMN "kind" SET DATA TYPE "public"."enum_contact_channels_channels_kind" USING "kind"::"public"."enum_contact_channels_channels_kind";`)
}
