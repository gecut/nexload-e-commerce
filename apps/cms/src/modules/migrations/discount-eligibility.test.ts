import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";

const migrationsDirectory = new URL("../../migrations/", import.meta.url);

async function readMigration(): Promise<string> {
  const files = await readdir(migrationsDirectory);
  const file = files.find((name) => name.endsWith("_discount_eligibility.ts"));
  assert.ok(file, "discount eligibility migration must exist");
  return readFile(new URL(file, migrationsDirectory), "utf8");
}

test("discount eligibility migration is additive and backfills legacy scope", async () => {
  const source = await readMigration();
  const down = source.slice(source.indexOf("export async function down"));

  assert.match(source, /CREATE TABLE "discount_products"/);
  assert.match(source, /CREATE TABLE "discount_categories"/);
  assert.match(source, /discount_products_discount_product_unique/);
  assert.match(source, /discount_categories_discount_category_unique/);
  assert.match(source, /UPDATE discounts SET scope = 'all'/);
  assert.match(source, /UPDATE orders/);
  assert.match(source, /jsonb_build_object\('scope', 'all', 'eligibleSubtotal', subtotal\)/);
  assert.match(source, /discount_scope_target_check/);
  assert.match(source, /lock_discount_scope/);
  assert.match(source, /product_categories_lock_for_discount_quote/);
  assert.match(source, /PERFORM lock_pricing_product/);
  assert.doesNotMatch(down, /DROP TABLE|DROP COLUMN|DROP CONSTRAINT|DROP FUNCTION/);
  assert.match(down, /no destructive down migration/i);
});
