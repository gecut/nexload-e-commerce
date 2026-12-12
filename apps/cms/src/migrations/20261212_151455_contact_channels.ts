import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Creates the contact-channels global and moves store_settings.support_phone / support_email
// into it. Two parts are written by hand; keep them if you regenerate this file:
// - up: before the DROP COLUMNs, each non-blank legacy value (phone first, then email) becomes
//   one channel row, trimmed but otherwise raw, shown in the footer and on the contact page.
//   A value that fails the new handle rule is still copied; the reader skips it with a warning.
//   The global row is created only when there is a value to copy, so the seed can still fill it.
// - down: the columns come back filled from the first phone and the first email row.

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_contact_channels_channels_placements" AS ENUM('banner', 'fab', 'footer', 'contact-page');
  CREATE TYPE "public"."enum_contact_channels_channels_kind" AS ENUM('instagram', 'telegram', 'whatsapp', 'eitaa', 'bale', 'rubika', 'aparat', 'linkedin', 'phone', 'email');
  CREATE TABLE "contact_channels_channels_placements" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_contact_channels_channels_placements",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "contact_channels_channels" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"kind" "enum_contact_channels_channels_kind" NOT NULL,
  	"handle" varchar NOT NULL,
  	"banner_text" varchar
  );
  
  CREATE TABLE "contact_channels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "contact_channels_channels_placements" ADD CONSTRAINT "contact_channels_channels_placements_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."contact_channels_channels"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "contact_channels_channels" ADD CONSTRAINT "contact_channels_channels_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."contact_channels"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "contact_channels_channels_placements_order_idx" ON "contact_channels_channels_placements" USING btree ("order");
  CREATE INDEX "contact_channels_channels_placements_parent_idx" ON "contact_channels_channels_placements" USING btree ("parent_id");
  CREATE INDEX "contact_channels_channels_order_idx" ON "contact_channels_channels" USING btree ("_order");
  CREATE INDEX "contact_channels_channels_parent_id_idx" ON "contact_channels_channels" USING btree ("_parent_id");

  CREATE TEMPORARY TABLE "contact_channels_legacy" AS
  SELECT "position", "kind", "handle"
  FROM (
    SELECT NULLIF(btrim("support_phone", E' \t\r\n'), '') AS "phone",
      NULLIF(btrim("support_email", E' \t\r\n'), '') AS "email"
    FROM "store_settings"
    ORDER BY "id"
    LIMIT 1
  ) AS "settings"
  CROSS JOIN LATERAL (
    VALUES (1, 'phone'::"enum_contact_channels_channels_kind", "settings"."phone"),
      (2, 'email'::"enum_contact_channels_channels_kind", "settings"."email")
  ) AS "candidate"("position", "kind", "handle")
  WHERE "handle" IS NOT NULL;

  INSERT INTO "contact_channels" ("updated_at", "created_at")
  SELECT now(), now()
  WHERE EXISTS (SELECT 1 FROM "contact_channels_legacy");

  WITH "inserted" AS (
    INSERT INTO "contact_channels_channels" ("_order", "_parent_id", "id", "kind", "handle")
    SELECT row_number() OVER (ORDER BY "legacy"."position"),
      (SELECT "id" FROM "contact_channels" ORDER BY "id" LIMIT 1),
      substr(md5(random()::text || clock_timestamp()::text || "legacy"."position"::text), 1, 24),
      "legacy"."kind",
      "legacy"."handle"
    FROM "contact_channels_legacy" AS "legacy"
    RETURNING "id"
  )
  INSERT INTO "contact_channels_channels_placements" ("order", "parent_id", "value")
  SELECT "placement"."order", "inserted"."id", "placement"."value"
  FROM "inserted"
  CROSS JOIN (
    VALUES (1, 'footer'::"enum_contact_channels_channels_placements"),
      (2, 'contact-page'::"enum_contact_channels_channels_placements")
  ) AS "placement"("order", "value");

  DROP TABLE "contact_channels_legacy";

  ALTER TABLE "store_settings" DROP COLUMN "support_phone";
  ALTER TABLE "store_settings" DROP COLUMN "support_email";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "store_settings" ADD COLUMN "support_phone" varchar;
  ALTER TABLE "store_settings" ADD COLUMN "support_email" varchar;

  UPDATE "store_settings"
  SET "support_phone" = (
      SELECT "handle" FROM "contact_channels_channels"
      WHERE "kind" = 'phone'
      ORDER BY "_parent_id", "_order"
      LIMIT 1
    ),
    "support_email" = (
      SELECT "handle" FROM "contact_channels_channels"
      WHERE "kind" = 'email'
      ORDER BY "_parent_id", "_order"
      LIMIT 1
    );

  DROP TABLE "contact_channels_channels_placements" CASCADE;
  DROP TABLE "contact_channels_channels" CASCADE;
  DROP TABLE "contact_channels" CASCADE;
  DROP TYPE "public"."enum_contact_channels_channels_placements";
  DROP TYPE "public"."enum_contact_channels_channels_kind";`)
}
