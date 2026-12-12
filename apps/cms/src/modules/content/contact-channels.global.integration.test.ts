import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";
import type { Payload } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { sql } from "@payloadcms/db-postgres";
import { createLocalReq } from "payload";

import { integrationPayload } from "../../../test/integration";
import { migrations } from "../../migrations";

type Row = Record<string, unknown>;
type Drizzle = { execute(query: unknown): Promise<{ rows: Row[] }> };

const payload = await integrationPayload();
const migration = migrations.find((entry) => entry.name.endsWith("_contact_channels"));

// The migration that moves the legacy support phone and email into this global.
function contactChannelsMigration(): NonNullable<typeof migration> {
  assert.ok(migration, "the contact_channels migration is registered");

  return migration;
}

function drizzleOf(database: Payload): Drizzle {
  return (database.db as unknown as { drizzle: Drizzle }).drizzle;
}

async function migrationArgs(database: Payload): Promise<MigrateDownArgs & MigrateUpArgs> {
  const req = await createLocalReq({}, database);

  return { db: drizzleOf(database), payload: database, req } as unknown as MigrateDownArgs & MigrateUpArgs;
}

// Moves the database back to the legacy shape and stores the given values in the old columns.
async function seedLegacySettings(database: Payload, phone: string | null, email: string | null): Promise<void> {
  await contactChannelsMigration().down(await migrationArgs(database));
  const drizzle = drizzleOf(database);

  await drizzle.execute(sql`DELETE FROM store_settings`);
  await drizzle.execute(sql`
    INSERT INTO store_settings (store_name, support_phone, support_email)
    VALUES ('کلاهت‌باکس', ${phone}, ${email})
  `);
}

async function storedChannels(database: Payload) {
  const global = await database.findGlobal({ slug: "contact-channels", depth: 0, overrideAccess: true });

  return (global.channels ?? []).map((row) => ({ handle: row.handle, kind: row.kind, placements: row.placements }));
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("the migration copies the legacy support phone and email into contact channel rows, phone first", async () => {
    await seedLegacySettings(payload, "+982188776655", "a@b.co");
    await contactChannelsMigration().up(await migrationArgs(payload));

    assert.deepEqual(await storedChannels(payload), [
      { handle: "+982188776655", kind: "phone", placements: ["footer", "contact-page"] },
      { handle: "a@b.co", kind: "email", placements: ["footer", "contact-page"] },
    ]);
  });

  test("the migration copies a legacy phone that fails the phone rule as it is, and skips a blank email", async () => {
    await seedLegacySettings(payload, " abc ", "  ");
    await contactChannelsMigration().up(await migrationArgs(payload));

    assert.deepEqual(await storedChannels(payload), [
      { handle: "abc", kind: "phone", placements: ["footer", "contact-page"] },
    ]);
  });

  test("the migration drops the legacy columns, and down restores them from the first phone and email rows", async () => {
    await seedLegacySettings(payload, "+982188776655", "a@b.co");
    await contactChannelsMigration().up(await migrationArgs(payload));
    const drizzle = drizzleOf(payload);
    const columns = await drizzle.execute(sql`
      SELECT column_name FROM information_schema.columns
      WHERE table_name = 'store_settings' AND column_name IN ('support_phone', 'support_email')
    `);

    assert.deepEqual(columns.rows, []);

    await contactChannelsMigration().down(await migrationArgs(payload));
    const restored = await drizzle.execute(sql`SELECT support_phone, support_email FROM store_settings`);

    assert.deepEqual(restored.rows, [{ support_email: "a@b.co", support_phone: "+982188776655" }]);

    // Leave the database migrated for the other integration files.
    await contactChannelsMigration().up(await migrationArgs(payload));
  });
}
