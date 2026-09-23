import { MigrateDownArgs, MigrateUpArgs, sql } from "@payloadcms/db-postgres";

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TYPE "public"."enum_faqs_category" AS ENUM('general', 'shipping', 'orders', 'pricing');
    ALTER TABLE "faqs" ADD COLUMN "category" "enum_faqs_category" DEFAULT 'general' NOT NULL;
    CREATE INDEX "faqs_category_idx" ON "faqs" USING btree ("category");
  `);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP INDEX "faqs_category_idx";
    ALTER TABLE "faqs" DROP COLUMN "category";
    DROP TYPE "public"."enum_faqs_category";
  `);
}
