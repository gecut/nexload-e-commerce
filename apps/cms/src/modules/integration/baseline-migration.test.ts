import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const migration = new URL(
  "../../migrations/20260727_144727_commerce_baseline.ts",
  import.meta.url,
);

test("baseline enforces race-sensitive commerce constraints", async () => {
  const source = await readFile(migration, "utf8");
  const up = source.slice(0, source.indexOf("async function generatedDestructiveDown"));

  assert.match(source, /addresses_one_default_per_customer_idx/);
  assert.match(source, /carts_one_active_per_customer_idx/);
  assert.match(source, /product_media_one_primary_per_product_idx/);
  assert.match(source, /cart_items_quantity_check/);
  assert.match(source, /discounts_policy_check/);
  assert.match(source, /commerce_order_number_seq/);
  assert.match(source, /orders_totals_check/);
  assert.match(source, /payments_amounts_check/);
  assert.match(source, /ON DELETE restrict/);
  assert.match(up, /staff_username_e164_check/);
  assert.match(up, /customers_phone_e164_check/);
  assert.match(up, /staff_username_idx/);
  assert.match(up, /customers_phone_idx/);
  assert.match(up, /"password_hash" varchar/);
  assert.match(up, /"password_failed_attempts" numeric DEFAULT 0/);
  assert.doesNotMatch(up, /CREATE TABLE "customers_sessions"/);
  assert.doesNotMatch(up, /customers_username/);
  assert.doesNotMatch(
    up.slice(
      up.indexOf('CREATE TABLE "staff"'),
      up.indexOf('CREATE TABLE "customers"'),
    ),
    /"phone" varchar/,
  );
  assert.match(up, /CHECK \("phone" ~ '\^\[\+\]989\[0-9\]\{9\}\$'\)/);
  assert.doesNotMatch(up, /CHECK \("phone" ~ '\^\\\+989/);
});

test("baseline refuses destructive rollback", async () => {
  const source = await readFile(migration, "utf8");
  const down = source.slice(source.indexOf("export async function down"));

  assert.doesNotMatch(down, /DROP TABLE/);
  assert.match(down, /no destructive down migration/i);
});
