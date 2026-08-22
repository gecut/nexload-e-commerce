import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";

const migrationsDirectory = new URL("../../migrations/", import.meta.url);

async function readMigration(): Promise<string> {
  const files = await readdir(migrationsDirectory);
  const file = files.find((name) => name.endsWith("_tier_pricing.ts"));
  assert.ok(file, "tier pricing migration must exist");
  return readFile(new URL(file, migrationsDirectory), "utf8");
}

test("tier pricing migration enforces relational and range invariants", async () => {
  const source = await readMigration();

  assert.match(source, /CREATE TABLE "pricing_tiers"/);
  assert.match(source, /CREATE TABLE "pricing_tier_prices"/);
  assert.match(source, /pricing_tiers_product_minimum_unique/);
  assert.match(source, /pricing_tier_prices_tier_variant_unique/);
  assert.match(source, /minimum_quantity >= 1/);
  assert.match(source, /maximum_quantity >= minimum_quantity/);
  assert.match(source, /pg_advisory_xact_lock/);
  assert.match(source, /pricing_tiers_prevent_overlap/);
  assert.match(source, /pricing_tiers_require_complete_prices/);
  assert.match(source, /product_variants_require_active_tier_prices/);
  assert.match(source, /PERFORM lock_pricing_product\(tier_product_id\);[\s\S]*SELECT product_id, active INTO tier_product_id/);
  assert.match(source, /PERFORM lock_pricing_product\(tier_product_id\);[\s\S]*SELECT product_id, active INTO variant_product_id/);
  assert.match(source, /cannot reparent a pricing tier with prices/);
  assert.match(source, /cannot reparent a variant with tier prices/);
});

test("tier pricing migration backfills immutable order item pricing", async () => {
  const source = await readMigration();
  const down = source.slice(source.indexOf("export async function down"));

  assert.match(source, /pricing_snapshot_source/);
  assert.match(source, /pricing_snapshot_base_unit_price/);
  assert.match(source, /pricing_snapshot_effective_unit_price/);
  assert.match(source, /UPDATE order_items/);
  assert.match(source, /pricing_snapshot_source = 'base'/);
  assert.match(source, /pricing_snapshot_base_unit_price = unit_price/);
  assert.match(source, /pricing_snapshot_effective_unit_price = unit_price/);
  assert.doesNotMatch(down, /DROP TABLE|DROP COLUMN|DROP CONSTRAINT|DROP FUNCTION/);
  assert.match(down, /no destructive down migration/i);
});
