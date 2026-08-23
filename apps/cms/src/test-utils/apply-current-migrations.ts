import { migrations } from "../migrations";

import type { MigrateUpArgs } from "@payloadcms/db-postgres";

export async function applyCurrentMigrations(
  db: MigrateUpArgs["db"],
): Promise<void> {
  for (const migration of migrations) {
    await migration.up({ db, } as MigrateUpArgs);
  }
}
