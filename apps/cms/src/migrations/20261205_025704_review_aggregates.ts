import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "reviews" ALTER COLUMN "order_item_id" DROP NOT NULL;
  ALTER TABLE "products" ADD COLUMN "review_count" numeric DEFAULT 0 NOT NULL;
  ALTER TABLE "products" ADD COLUMN "rating_sum" numeric DEFAULT 0 NOT NULL;`)
  await db.execute(sql`
  UPDATE products p
  SET review_count = s.c, rating_sum = s.r
  FROM (
    SELECT product_id, count(*) AS c, sum(rating) AS r
    FROM reviews
    WHERE status = 'approved'
    GROUP BY product_id
  ) s
  WHERE p.id = s.product_id;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "reviews" ALTER COLUMN "order_item_id" SET NOT NULL;
  ALTER TABLE "products" DROP COLUMN "review_count";
  ALTER TABLE "products" DROP COLUMN "rating_sum";`)
}
