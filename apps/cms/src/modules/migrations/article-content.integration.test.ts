import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { drizzle } from "@payloadcms/db-postgres/drizzle/node-postgres";
import { Client } from "pg";

import { up as baselineUp } from "../../migrations/20260727_144727_commerce_baseline";
import { up as hardeningUp } from "../../migrations/20260822_153941_commerce_hardening";
import { up as tierPricingUp } from "../../migrations/20260822_164423_tier_pricing";
import { up as discountEligibilityUp } from "../../migrations/20260822_180000_discount_eligibility";
import { up as notificationsUp } from "../../migrations/20260823_090000_notifications";
import { up as articleContentUp } from "../../migrations/20260823_132641_article_content";

// eslint-disable-next-line turbo/no-undeclared-env-vars
const databaseUrl = process.env.TEST_DATABASE_URL;

test("article content migrates a fresh baseline without changing existing pages", {
  skip: databaseUrl ? false : "TEST_DATABASE_URL is not configured",
}, async () => {
  assert.ok(databaseUrl);
  const sourceUrl = new URL(databaseUrl);
  const maintenanceUrl = new URL(sourceUrl);
  maintenanceUrl.pathname = "/postgres";
  const databaseName = `nexload_articles_${randomUUID().replaceAll("-", "")}`;
  const admin = new Client({ connectionString: maintenanceUrl.toString(), });
  await admin.connect();
  let created = false;
  try {
    await admin.query(`CREATE DATABASE "${databaseName}"`);
    created = true;
    const testUrl = new URL(sourceUrl);
    testUrl.pathname = `/${databaseName}`;
    const client = new Client({ connectionString: testUrl.toString(), });
    await client.connect();
    try {
      const db = drizzle(client);
      await baselineUp({ db, } as never);
      await hardeningUp({ db, } as never);
      await tierPricingUp({ db, } as never);
      await discountEligibilityUp({ db, } as never);
      await notificationsUp({ db, } as never);
      await client.query(`
        INSERT INTO pages (title, slug, content, _status)
        VALUES ('صفحه موجود', 'existing-page', '{}'::jsonb, 'published')
      `);

      await articleContentUp({ db, } as never);

      const page = await client.query<{ title: string }>(
        "SELECT title FROM pages WHERE slug = 'existing-page'",
      );
      assert.deepEqual(page.rows, [{ title: "صفحه موجود", }]);
      const tables = await client.query<{ table_name: string }>(`
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_name IN ('article_categories', 'articles', '_articles_v')
        ORDER BY table_name
      `);
      assert.deepEqual(tables.rows.map((row) => row.table_name), [
        "_articles_v",
        "article_categories",
        "articles",
      ]);
      const indexes = await client.query<{ indexname: string }>(`
        SELECT indexname FROM pg_indexes
        WHERE schemaname = 'public' AND indexname = 'articles_published_at_idx'
      `);
      assert.equal(indexes.rowCount, 1);
    } finally {
      await client.end();
    }
  } finally {
    if (created) await admin.query(`DROP DATABASE "${databaseName}"`);
    await admin.end();
  }
});
