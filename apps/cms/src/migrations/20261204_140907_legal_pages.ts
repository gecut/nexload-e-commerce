import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "legal_pages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"terms_content" jsonb,
  	"terms_title" varchar NOT NULL,
  	"terms_updated_on" timestamp(3) with time zone,
  	"terms_seo_description" varchar,
  	"terms_seo_title" varchar,
  	"privacy_content" jsonb,
  	"privacy_title" varchar NOT NULL,
  	"privacy_updated_on" timestamp(3) with time zone,
  	"privacy_seo_description" varchar,
  	"privacy_seo_title" varchar,
  	"returns_content" jsonb,
  	"returns_title" varchar NOT NULL,
  	"returns_updated_on" timestamp(3) with time zone,
  	"returns_seo_description" varchar,
  	"returns_seo_title" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  `)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "legal_pages" CASCADE;`)
}
