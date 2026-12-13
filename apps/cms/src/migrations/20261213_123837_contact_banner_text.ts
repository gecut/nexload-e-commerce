import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Moves the banner text from the channel rows to the global: the top banner now carries one
// staff-written announcement and shows every `banner` channel as an icon.
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "contact_channels" ADD COLUMN "banner_text" varchar;`)
  // Keep today's banner: the text of the first row with the banner placement, if it has one.
  await db.execute(sql`
   UPDATE "contact_channels" AS g SET "banner_text" = (
     SELECT NULLIF(btrim(c."banner_text"), '')
     FROM "contact_channels_channels" AS c
     JOIN "contact_channels_channels_placements" AS p ON p."parent_id" = c."id" AND p."value" = 'banner'
     WHERE c."_parent_id" = g."id"
     ORDER BY c."_order"
     LIMIT 1
   );`)
  await db.execute(sql`
   ALTER TABLE "contact_channels_channels" DROP COLUMN "banner_text";`)
}

// Lossy: the global text is not copied back to a row.
export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "contact_channels_channels" ADD COLUMN "banner_text" varchar;
  ALTER TABLE "contact_channels" DROP COLUMN "banner_text";`)
}
