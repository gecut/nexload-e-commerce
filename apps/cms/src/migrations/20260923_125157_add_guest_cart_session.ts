import { MigrateDownArgs, MigrateUpArgs, sql } from "@payloadcms/db-postgres";

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "carts" ALTER COLUMN "customer_id" DROP NOT NULL;
    ALTER TABLE "carts" ADD COLUMN "anonymous_session_id" varchar;
    CREATE INDEX "carts_anonymous_session_id_idx" ON "carts" USING btree ("anonymous_session_id");
  `);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP INDEX "carts_anonymous_session_id_idx";
    ALTER TABLE "carts" ALTER COLUMN "customer_id" SET NOT NULL;
    ALTER TABLE "carts" DROP COLUMN "anonymous_session_id";
  `);
}

