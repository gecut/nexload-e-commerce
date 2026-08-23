import { sql } from "@payloadcms/db-postgres";

import type { MigrateUpArgs } from "@payloadcms/db-postgres";

export async function up({ db, }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "order_pricing_snapshot_backfill_audits" (
      "migration_name" varchar PRIMARY KEY,
      "rows_found" integer NOT NULL,
      "rows_backfilled" integer NOT NULL,
      "remaining_rows" integer NOT NULL,
      "recorded_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      CONSTRAINT "order_pricing_snapshot_backfill_audits_counts_check"
        CHECK (
          "rows_found" >= 0
          AND "rows_backfilled" >= 0
          AND "remaining_rows" >= 0
        )
    );

    DO $$
    DECLARE
      backfilled_count integer;
      found_count integer;
      remaining_count integer;
    BEGIN
      UPDATE review_purchase_audits AS review_purchase_audits
      SET resolved_at = now()
      FROM reviews AS reviews
      INNER JOIN order_items AS order_items
        ON order_items.id = reviews.order_item_id
      INNER JOIN orders AS orders
        ON orders.id = order_items.order_id
      WHERE review_purchase_audits.review_id = reviews.id
        AND review_purchase_audits.resolved_at IS NULL
        AND reviews.order_item_id IS NOT NULL
        AND order_items.product_id = reviews.product_id
        AND orders.customer_id = reviews.customer_id
        AND orders.status IN ('paid', 'processing', 'shipped', 'delivered');

      IF EXISTS (
        SELECT 1
        FROM reviews AS reviews
        WHERE reviews.order_item_id IS NULL
      ) OR EXISTS (
        SELECT 1
        FROM review_purchase_audits AS review_purchase_audits
        WHERE review_purchase_audits.resolved_at IS NULL
      ) THEN
        RAISE EXCEPTION 'verified review purchase audit unresolved';
      END IF;

      IF NOT EXISTS (
        SELECT 1
        FROM "order_pricing_snapshot_backfill_audits"
        WHERE "migration_name" = '20260823-210000-order-pricing-snapshot-enforcement'
      ) THEN
        SELECT count(*)::integer INTO found_count
        FROM "order_items"
        WHERE "pricing_snapshot_source" IS NULL
          OR "pricing_snapshot_base_unit_price" IS NULL
          OR "pricing_snapshot_effective_unit_price" IS NULL;

      UPDATE order_items
      SET
        pricing_snapshot_source = COALESCE(pricing_snapshot_source, 'base'),
        pricing_snapshot_base_unit_price = COALESCE(
          pricing_snapshot_base_unit_price,
          unit_price
        ),
        pricing_snapshot_effective_unit_price = COALESCE(
          pricing_snapshot_effective_unit_price,
          unit_price
        )
      WHERE pricing_snapshot_source IS NULL
        OR pricing_snapshot_base_unit_price IS NULL
        OR pricing_snapshot_effective_unit_price IS NULL;
        GET DIAGNOSTICS backfilled_count = ROW_COUNT;

        SELECT count(*)::integer INTO remaining_count
        FROM "order_items"
        WHERE "pricing_snapshot_source" IS NULL
          OR "pricing_snapshot_base_unit_price" IS NULL
          OR "pricing_snapshot_effective_unit_price" IS NULL;

        INSERT INTO "order_pricing_snapshot_backfill_audits" (
          "migration_name",
          "rows_found",
          "rows_backfilled",
          "remaining_rows"
        ) VALUES (
          '20260823-210000-order-pricing-snapshot-enforcement',
          found_count,
          backfilled_count,
          remaining_count
        );
      END IF;

      IF EXISTS (
        SELECT 1
        FROM "order_items"
        WHERE "pricing_snapshot_source" IS NULL
          OR "pricing_snapshot_base_unit_price" IS NULL
          OR "pricing_snapshot_effective_unit_price" IS NULL
      ) THEN
        RAISE EXCEPTION 'order pricing snapshot backfill incomplete';
      END IF;
    END;
    $$;

    ALTER TABLE "order_items"
      ALTER COLUMN pricing_snapshot_source SET NOT NULL,
      ALTER COLUMN pricing_snapshot_base_unit_price SET NOT NULL,
      ALTER COLUMN pricing_snapshot_effective_unit_price SET NOT NULL;

    ALTER TABLE "reviews"
      ALTER COLUMN order_item_id SET NOT NULL;
  `);
}

export async function down(): Promise<void> {
  throw new Error(
    "Order pricing snapshot enforcement has no destructive down migration.",
  );
}
