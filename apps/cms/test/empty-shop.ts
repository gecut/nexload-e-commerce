import type { Payload } from "payload";

import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { postgresAdapter } from "@payloadcms/db-postgres";
import { sql } from "@payloadcms/db-postgres/drizzle";

const uploadSlugs = ["custom-order-files", "media", "return-photos"] as const;

/**
 * Runs `work` on a migrated database of its own, next to the test database, and drops it afterwards. For what must see
 * a whole shop from its first row, which the shared test database cannot offer. Uploads go to a temporary folder.
 */
export async function withEmptyShop(neighbour: Payload, work: (payload: Payload) => Promise<void>): Promise<void> {
  const [{ default: config }, { getPayload }] = await Promise.all([import("../src/payload.config"), import("payload")]);
  const name = `shop_empty_${randomUUID().replaceAll("-", "").slice(0, 12)}`;
  const url = new URL(String(process.env.TEST_DATABASE_URL));
  const uploads = await mkdtemp(path.join(tmpdir(), "empty-shop-"));

  url.pathname = `/${name}`;
  await neighbour.db.drizzle.execute(sql`CREATE DATABASE ${sql.identifier(name)}`);
  try {
    const payload = await getPayload({
      config: {
        ...await config,
        db: {
          allowIDOnCreate: false,
          name: "postgres",
          ...postgresAdapter({ pool: { connectionString: url.href, }, push: false, }),
        },
      },
      key: name,
    });
    // The payloads of one process share their upload settings, so the folders go back afterwards.
    const settings = uploadSlugs.map((slug) => payload.collections[slug].config.upload);
    const folders = settings.map(({ staticDir }) => staticDir);

    for (const [index, slug] of uploadSlugs.entries()) Object.assign(settings[index] ?? {}, { staticDir: path.join(uploads, slug), });
    try {
      await payload.db.migrate();
      await work(payload);
    } finally {
      for (const [index, folder] of folders.entries()) Object.assign(settings[index] ?? {}, { staticDir: folder, });
      await payload.destroy();
      // Payload leaves the connections open, and an open one breaks when its database goes.
      await payload.db.pool.end();
    }
  } finally {
    await neighbour.db.drizzle.execute(sql`DROP DATABASE ${sql.identifier(name)} WITH (FORCE)`);
    await rm(uploads, { force: true, recursive: true, });
  }
}
