import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { drizzle } from "@payloadcms/db-postgres/drizzle/node-postgres";
import { Client } from "pg";

import { migrations } from "../../migrations";

// eslint-disable-next-line turbo/no-undeclared-env-vars
const databaseUrl = process.env.TEST_DATABASE_URL;

test("snapshot enforcement upgrades a real baseline database and preserves its audit", {
  skip: databaseUrl ? false : "TEST_DATABASE_URL is not configured",
  timeout: 120_000,
}, async () => {
  assert.ok(databaseUrl);
  const sourceUrl = new URL(databaseUrl);
  const maintenanceUrl = new URL(sourceUrl);
  maintenanceUrl.pathname = "/postgres";
  const databaseName = `nexload_snapshot_enforce_${randomUUID().replaceAll("-", "")}`;
  const admin = new Client({ connectionString: maintenanceUrl.toString(), });
  await admin.connect();
  let databaseCreated = false;
  try {
    await admin.query(`CREATE DATABASE "${databaseName}"`);
    databaseCreated = true;
    const testUrl = new URL(sourceUrl);
    testUrl.pathname = `/${databaseName}`;
      const client = new Client({ connectionString: testUrl.toString(), });
      await client.connect();
      try {
        const db = drizzle(client);
      const enforcementIndex = migrations.findIndex(
        ({ name, }) => name === "20260823-210000-order-pricing-snapshot-enforcement",
      );
      assert.ok(enforcementIndex >= 0);
      for (const migration of migrations.slice(0, enforcementIndex)) {
        await migration.up({ db, } as never);
      }
      await client.query(
        "ALTER TABLE order_items ALTER COLUMN unit_price DROP NOT NULL",
      );
      await client.query(
        "ALTER TABLE reviews ALTER COLUMN order_item_id DROP NOT NULL",
      );
      await client.query("SET session_replication_role = replica");
      try {
        await client.query(`
          INSERT INTO order_items (
            order_id,
            quantity,
            unit_price,
            line_total,
            product_snapshot_product_id,
            product_snapshot_variant_id,
            product_snapshot_sku,
            product_snapshot_slug,
            product_snapshot_title,
            product_snapshot_variant_title
          ) VALUES (
            999999,
            2,
            137,
            274,
            'legacy-product',
            'legacy-variant',
            'LEGACY-SKU',
            'legacy-product',
            'Legacy product',
            'Legacy variant'
          )
        `);
        await client.query(`
          INSERT INTO order_items (
            order_id,
            quantity,
            unit_price,
            line_total,
            product_snapshot_product_id,
            product_snapshot_variant_id,
            product_snapshot_sku,
            product_snapshot_slug,
            product_snapshot_title,
            product_snapshot_variant_title
          ) VALUES (
            999998,
            1,
            NULL,
            0,
            'broken-product',
            'broken-variant',
            'BROKEN-SKU',
            'broken-product',
            'Broken product',
            'Broken variant'
          )
        `);
      } finally {
        await client.query("SET session_replication_role = origin");
      }

      const customer = await client.query<{ id: number }>(`
        INSERT INTO customers (phone)
        VALUES ('+989120000001')
        RETURNING id
      `);
      const product = await client.query<{ id: number }>(`
        INSERT INTO products (title, slug, status)
        VALUES ('Review product', 'review-product', 'published')
        RETURNING id
      `);
      const customerId = customer.rows[0]?.id;
      const productId = product.rows[0]?.id;
      assert.ok(customerId);
      assert.ok(productId);
      const order = await client.query<{ id: number }>(`
        INSERT INTO orders (
          customer_id,
          number,
          idempotency_key,
          payment_deadline,
          status,
          subtotal,
          shipping_amount,
          discount_amount,
          final_amount,
          customer_snapshot_first_name,
          customer_snapshot_last_name,
          customer_snapshot_phone,
          shipping_address_snapshot_recipient_first_name,
          shipping_address_snapshot_recipient_last_name,
          shipping_address_snapshot_recipient_phone,
          shipping_address_snapshot_province,
          shipping_address_snapshot_city,
          shipping_address_snapshot_postal_code,
          shipping_address_snapshot_address_line,
          shipping_address_snapshot_plaque,
          shipping_method_snapshot_code,
          shipping_method_snapshot_delivery_estimate,
          shipping_method_snapshot_price,
          shipping_method_snapshot_title
        ) VALUES (
          $1,
          'REVIEW-ORDER',
          'review-order-idempotency',
          now() + interval '1 hour',
          'paid',
          100,
          0,
          0,
          100,
          'Review',
          'Customer',
          '+989120000001',
          'Review',
          'Customer',
          '+989120000001',
          'Tehran',
          'Tehran',
          '1234567890',
          'Test address',
          '1',
          'test',
          'one day',
          0,
          'Test shipping'
        )
        RETURNING id
      `, [customerId]);
      const orderId = order.rows[0]?.id;
      assert.ok(orderId);
      const purchasedItem = await client.query<{ id: number }>(`
        INSERT INTO order_items (
          order_id,
          product_id,
          quantity,
          unit_price,
          line_total,
          pricing_snapshot_source,
          pricing_snapshot_base_unit_price,
          pricing_snapshot_effective_unit_price,
          product_snapshot_product_id,
          product_snapshot_variant_id,
          product_snapshot_sku,
          product_snapshot_slug,
          product_snapshot_title,
          product_snapshot_variant_title
        ) VALUES (
          $1,
          $2,
          1,
          100,
          100,
          'base',
          100,
          100,
          'review-product',
          'review-variant',
          'REVIEW-SKU',
          'review-product',
          'Review product',
          'Default'
        )
        RETURNING id
      `, [orderId, productId]);
      const purchasedItemId = purchasedItem.rows[0]?.id;
      assert.ok(purchasedItemId);
      const review = await client.query<{ id: number }>(`
        INSERT INTO reviews (
          customer_id,
          product_id,
          order_item_id,
          verified_purchase,
          rating,
          body,
          status
        ) VALUES ($1, $2, NULL, NULL, 4, 'Legacy review', 'approved')
        RETURNING id
      `, [customerId, productId]);
      const reviewId = review.rows[0]?.id;
      assert.ok(reviewId);
      const reviewAuditMigration = migrations.find(
        ({ name, }) => name === "20260823_180000_verified_reviews",
      );
      assert.ok(reviewAuditMigration);
      await reviewAuditMigration.up({ db, } as never);

      const enforcement = migrations[enforcementIndex];
      assert.ok(enforcement);
      await assert.rejects(
        enforcement?.up({ db, } as never),
        /verified review purchase audit unresolved/,
      );
      const nullabilityAfterReviewFailure = await client.query<{
        column_name: string
        is_nullable: string
        table_name: string
      }>(`
        SELECT table_name, column_name, is_nullable
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND (
            (table_name = 'reviews' AND column_name = 'order_item_id')
            OR (
              table_name = 'order_items'
              AND column_name = 'pricing_snapshot_source'
            )
          )
        ORDER BY table_name
      `);
      assert.deepEqual(nullabilityAfterReviewFailure.rows, [
        {
          column_name: "pricing_snapshot_source",
          is_nullable: "YES",
          table_name: "order_items",
        },
        {
          column_name: "order_item_id",
          is_nullable: "YES",
          table_name: "reviews",
        },
      ]);
      await client.query(
        "UPDATE reviews SET order_item_id = $1 WHERE id = $2",
        [purchasedItemId, reviewId],
      );
      await assert.rejects(
        enforcement?.up({ db, } as never),
        /order pricing snapshot backfill incomplete/,
      );
      const unresolvedAfterSnapshotFailure = await client.query<{
        resolved_at: Date | null
      }>(`
        SELECT resolved_at
        FROM review_purchase_audits
        WHERE review_id = $1
      `, [reviewId]);
      assert.equal(unresolvedAfterSnapshotFailure.rows[0]?.resolved_at, null);
      const nullabilityAfterSnapshotFailure = await client.query<{
        column_name: string
        is_nullable: string
        table_name: string
      }>(`
        SELECT table_name, column_name, is_nullable
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND (
            (table_name = 'reviews' AND column_name = 'order_item_id')
            OR (
              table_name = 'order_items'
              AND column_name = 'pricing_snapshot_source'
            )
          )
        ORDER BY table_name
      `);
      assert.deepEqual(
        nullabilityAfterSnapshotFailure.rows,
        nullabilityAfterReviewFailure.rows,
      );
      await client.query("DELETE FROM order_items WHERE order_id = 999998");
      await client.query(
        "ALTER TABLE order_items ALTER COLUMN unit_price SET NOT NULL",
      );
      await enforcement?.up({ db, } as never);

      const resolvedReviewAudit = await client.query<{
        resolved_at: Date | null
      }>(`
        SELECT resolved_at
        FROM review_purchase_audits
        WHERE review_id = $1
      `, [reviewId]);
      assert.ok(resolvedReviewAudit.rows[0]?.resolved_at);

      const audit = await client.query<{
        recorded_at: Date
        remaining_rows: number
        rows_backfilled: number
        rows_found: number
      }>(`
        SELECT rows_found, rows_backfilled, remaining_rows, recorded_at
        FROM order_pricing_snapshot_backfill_audits
        WHERE migration_name = '20260823-210000-order-pricing-snapshot-enforcement'
      `);
      assert.deepEqual(audit.rows, [{
        recorded_at: audit.rows[0]?.recorded_at,
        remaining_rows: 0,
        rows_backfilled: 1,
        rows_found: 1,
      }]);
      const recordedAt = audit.rows[0]?.recorded_at;
      assert.ok(recordedAt);
      await enforcement?.up({ db, } as never);
      const repeatedAudit = await client.query<{ recorded_at: Date }>(`
        SELECT recorded_at
        FROM order_pricing_snapshot_backfill_audits
        WHERE migration_name = '20260823-210000-order-pricing-snapshot-enforcement'
      `);
      assert.equal(repeatedAudit.rows[0]?.recorded_at.getTime(), recordedAt.getTime());

      const migrated = await client.query<{
        base: string
        effective: string
        source: string
      }>(`
        SELECT
          pricing_snapshot_source AS source,
          pricing_snapshot_base_unit_price::text AS base,
          pricing_snapshot_effective_unit_price::text AS effective
        FROM order_items
        WHERE order_id = 999999
      `);
      assert.deepEqual(migrated.rows, [{
        base: "137",
        effective: "137",
        source: "base",
      }]);

      const nullability = await client.query<{
        column_name: string
        is_nullable: string
      }>(`
        SELECT column_name, is_nullable
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'order_items'
          AND column_name IN (
            'pricing_snapshot_source',
            'pricing_snapshot_base_unit_price',
            'pricing_snapshot_effective_unit_price'
          )
        ORDER BY column_name
      `);
      assert.deepEqual(nullability.rows, [
        { column_name: "pricing_snapshot_base_unit_price", is_nullable: "NO", },
        { column_name: "pricing_snapshot_effective_unit_price", is_nullable: "NO", },
        { column_name: "pricing_snapshot_source", is_nullable: "NO", },
      ]);
      const reviewNullability = await client.query<{ is_nullable: string }>(`
        SELECT is_nullable
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'reviews'
          AND column_name = 'order_item_id'
      `);
      assert.equal(reviewNullability.rows[0]?.is_nullable, "NO");
    } finally {
      await client.end();
    }
  } finally {
    if (databaseCreated) await admin.query(`DROP DATABASE "${databaseName}"`);
    await admin.end();
  }
});
