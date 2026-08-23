import { sql } from "@payloadcms/db-postgres";

import type { MigrateUpArgs } from "@payloadcms/db-postgres";

export async function up({ db, }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "review_purchase_audits" (
      "review_id" integer PRIMARY KEY,
      "customer_id" integer NOT NULL,
      "product_id" integer NOT NULL,
      "issue" varchar NOT NULL,
      "observed_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "resolved_at" timestamp(3) with time zone,
      CONSTRAINT "review_purchase_audits_review_id_fk"
        FOREIGN KEY ("review_id") REFERENCES "public"."reviews"("id")
        ON DELETE restrict ON UPDATE no action,
      CONSTRAINT "review_purchase_audits_issue_check"
        CHECK ("issue" = 'missing-order-item')
    );

    COMMENT ON TABLE "review_purchase_audits" IS
      'Durable audit of legacy reviews that cannot yet prove an order item; rows require manual resolution.';

    INSERT INTO "review_purchase_audits" (
      "review_id",
      "customer_id",
      "product_id",
      "issue"
    )
    SELECT
      "id",
      "customer_id",
      "product_id",
      'missing-order-item'
    FROM "reviews"
    WHERE "order_item_id" IS NULL
    ON CONFLICT ("review_id") DO NOTHING;

    CREATE UNIQUE INDEX IF NOT EXISTS "customer_product_1_idx"
      ON "reviews" USING btree ("customer_id", "product_id");
  `);
}

export async function down(): Promise<void> {
  throw new Error(
    "بازگردانی ممیزی دیدگاه خریدار تأییدشده مخرب است و پشتیبانی نمی‌شود.",
  );
}
