import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const migration = new URL(
  "../../migrations/20260823-210000-order-pricing-snapshot-enforcement.ts",
  import.meta.url,
);

test("snapshot enforcement records and completes backfill before NOT NULL", async () => {
  const source = await readFile(migration, "utf8");
  const audit = source.indexOf("order_pricing_snapshot_backfill_audits");
  const backfill = source.indexOf("UPDATE order_items");
  const verify = source.indexOf("remaining_count", backfill);
  const enforce = source.indexOf("ALTER COLUMN pricing_snapshot_source SET NOT NULL");

  assert.ok(audit >= 0);
  assert.ok(backfill > audit);
  assert.ok(verify > backfill);
  assert.ok(enforce > verify);
  assert.match(source, /pricing_snapshot_base_unit_price = COALESCE/);
  assert.match(source, /pricing_snapshot_effective_unit_price = COALESCE/);
  assert.match(source, /RAISE EXCEPTION 'order pricing snapshot backfill incomplete'/);
  assert.match(source, /IF NOT EXISTS \([\s\S]*order_pricing_snapshot_backfill_audits/);
  assert.doesNotMatch(source, /ON CONFLICT[\s\S]*DO UPDATE/);
});

test("final enforcement resolves proven review audits and rejects unresolved rows", async () => {
  const source = await readFile(migration, "utf8");
  const resolveAudit = source.indexOf("UPDATE review_purchase_audits");
  const rejectUnresolved = source.indexOf("verified review purchase audit unresolved");
  const enforceReview = source.indexOf(
    "ALTER COLUMN order_item_id SET NOT NULL",
  );

  assert.ok(resolveAudit >= 0);
  assert.ok(rejectUnresolved > resolveAudit);
  assert.ok(enforceReview > rejectUnresolved);
  assert.match(source, /reviews\.order_item_id IS NULL/);
  assert.match(source, /review_purchase_audits\.resolved_at IS NULL/);
  assert.doesNotMatch(source, /DELETE FROM reviews|DELETE FROM review_purchase_audits/);
});

test("snapshot enforcement refuses destructive rollback", async () => {
  const source = await readFile(migration, "utf8");
  const down = source.slice(source.indexOf("export async function down"));

  assert.doesNotMatch(down, /DROP TABLE|DROP COLUMN|DROP CONSTRAINT/);
  assert.match(down, /no destructive down migration/i);
});
