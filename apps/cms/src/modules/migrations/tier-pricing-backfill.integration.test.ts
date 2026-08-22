import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { drizzle } from "@payloadcms/db-postgres/drizzle/node-postgres";
import { Client } from "pg";

import { up as baselineUp } from "../../migrations/20260727_144727_commerce_baseline";
import { up as hardeningUp } from "../../migrations/20260822_153941_commerce_hardening";
import { up as tierPricingUp } from "../../migrations/20260822_164423_tier_pricing";

// eslint-disable-next-line turbo/no-undeclared-env-vars
const databaseUrl = process.env.TEST_DATABASE_URL;

test("tier migration backfills a real legacy order item after baseline and hardening", {
  skip: databaseUrl ? false : "TEST_DATABASE_URL is not configured",
}, async () => {
  assert.ok(databaseUrl);
  const sourceUrl = new URL(databaseUrl);
  const maintenanceUrl = new URL(sourceUrl);
  maintenanceUrl.pathname = "/postgres";
  const databaseName = `nexload_tier_backfill_${randomUUID().replaceAll("-", "")}`;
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
      await baselineUp({ db, } as never);
      await hardeningUp({ db, } as never);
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
          ) VALUES (999999, 2, 137, 274, 'legacy-product', 'legacy-variant',
            'LEGACY-SKU', 'legacy-product', 'Legacy product', 'Legacy variant')
        `);
      } finally {
        await client.query("SET session_replication_role = origin");
      }
      await tierPricingUp({ db, } as never);
      const migrated = await client.query<{
        base: string
        effective: string
        source: string
      }>(`
        SELECT pricing_snapshot_source AS source,
          pricing_snapshot_base_unit_price::text AS base,
          pricing_snapshot_effective_unit_price::text AS effective
        FROM order_items
      `);
      assert.deepEqual(migrated.rows, [{ base: "137", effective: "137", source: "base", }]);
    } finally {
      await client.end();
    }
  } finally {
    if (databaseCreated) {
      await admin.query(`DROP DATABASE "${databaseName}"`);
    }
    await admin.end();
  }
});
