import assert from "node:assert/strict";
import { test } from "node:test";

import { migrations } from "../src/migrations";

type MigrateUp = (typeof migrations)[number]["up"];

/** The SQL text of a migration, read without a database. */
async function sqlOf(migrate: MigrateUp): Promise<string> {
  const statements: string[] = [];
  const db = {
    execute: (query: { queryChunks: { value?: string[] }[] }) => {
      statements.push(...query.queryChunks.flatMap((chunk) => chunk.value ?? []));

      return Promise.resolve();
    },
  };

  await migrate({ db } as unknown as Parameters<MigrateUp>[0]);

  return statements.join("\n");
}

// The Payload config cannot express these parts, so a baseline that is generated again loses them without a word.
const HAND_WRITTEN = [
  // Read with nextval() by checkout and by custom orders: without them no order can be placed.
  /CREATE SEQUENCE IF NOT EXISTS "commerce_order_number_seq" START WITH 1001;/u,
  /CREATE SEQUENCE IF NOT EXISTS "commerce_custom_order_number_seq" START WITH 1;/u,
  /INDEX "order_purpose_idx" .*WHERE "order_id" IS NOT NULL;/u,
  /INDEX "customOrder_purpose_idx" .*WHERE "custom_order_id" IS NOT NULL;/u,
];

test("the migrations keep the parts that are written by hand", async () => {
  const created = (await Promise.all(migrations.map(({ up }) => sqlOf(up)))).join("\n");

  assert.deepEqual(HAND_WRITTEN.filter((part) => !part.test(created)).map(String), []);
});
