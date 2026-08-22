import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const migration = new URL(
  "../../migrations/20260822_153941_commerce_hardening.ts",
  import.meta.url,
);

test("commerce hardening adds the stock release marker without destructive rollback", async () => {
  const source = await readFile(migration, "utf8");
  const down = source.slice(source.indexOf("export async function down"));

  assert.match(source, /ADD COLUMN "stock_released_at"/);
  assert.match(source, /orders_stock_released_at_idx/);
  assert.doesNotMatch(down, /DROP COLUMN|DROP INDEX/);
  assert.match(down, /no destructive down migration/i);
});
