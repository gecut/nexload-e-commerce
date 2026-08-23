import assert from "node:assert/strict";
import { randomInt, randomUUID } from "node:crypto";
import test from "node:test";

import { drizzle } from "@payloadcms/db-postgres/drizzle/node-postgres";
import { Client } from "pg";

import { contentHandlers } from "./content.operations";
import { applyCurrentMigrations } from "../../test-utils/apply-current-migrations";

import type { Payload, PayloadRequest } from "payload";

// eslint-disable-next-line turbo/no-undeclared-env-vars
const databaseUrl = process.env.TEST_DATABASE_URL;

type PoolClient = { release?: () => void };
type PayloadPool = {
  _clients?: PoolClient[]
  _idle?: Array<{ client: PoolClient }>
  end?: () => Promise<void>
};

async function closePayload(payload: Payload): Promise<void> {
  const pool = (payload.db as typeof payload.db & { pool?: PayloadPool }).pool;
  if (pool) {
    const idle = new Set(pool._idle?.map(({ client, }) => client) ?? []);
    for (const client of pool._clients ?? []) {
      if (!idle.has(client)) client.release?.();
    }
    await pool.end?.();
  }
  await payload.destroy();
}

async function localRequest(
  payload: Payload,
  user: PayloadRequest["user"],
): Promise<PayloadRequest> {
  const { createLocalReq, } = await import("payload");
  return createLocalReq({ user: user ?? undefined, }, payload);
}

test("real Payload hides article drafts then publishes with audit and outbox atomically", {
  skip: databaseUrl ? false : "TEST_DATABASE_URL is not configured",
}, async () => {
  assert.ok(databaseUrl);
  const sourceUrl = new URL(databaseUrl);
  const maintenanceUrl = new URL(sourceUrl);
  maintenanceUrl.pathname = "/postgres";
  const databaseName = `nexload_article_api_${randomUUID().replaceAll("-", "")}`;
  const admin = new Client({ connectionString: maintenanceUrl.toString(), });
  await admin.connect();
  let created = false;
  let payload: Payload | undefined;
  try {
    await admin.query(`CREATE DATABASE "${databaseName}"`);
    created = true;
    const testUrl = new URL(sourceUrl);
    testUrl.pathname = `/${databaseName}`;
    const migrationClient = new Client({ connectionString: testUrl.toString(), });
    await migrationClient.connect();
    try {
      const db = drizzle(migrationClient);
      await applyCurrentMigrations(db);
    } finally {
      await migrationClient.end();
    }

    // eslint-disable-next-line turbo/no-undeclared-env-vars
    process.env.DATABASE_URL = testUrl.toString();
    (process.env as Record<string, string | undefined>).NODE_ENV = "test";
    const { getPayload, } = await import("payload");
    const { default: config, } = await import("../../payload.config");
    const resolvedConfig = await config;
    payload = await getPayload({
      config: Promise.resolve({
        ...resolvedConfig,
        admin: {
          ...resolvedConfig.admin,
          importMap: { ...resolvedConfig.admin.importMap, autoGenerate: false, },
        },
        jobs: { ...resolvedConfig.jobs, autoRun: [], },
        telemetry: false,
        typescript: { ...resolvedConfig.typescript, autoGenerate: false, },
      }),
    });
    const staff = await payload.create({
      collection: "staff",
      data: {
        firstName: "مدیر",
        lastName: "محتوا",
        password: randomUUID(),
        role: "admin",
        status: "active",
        username: `09${randomInt(100_000_000, 1_000_000_000)}`,
      },
      overrideAccess: true,
    });
    const staffReq = await localRequest(payload, {
      ...staff,
      collection: "staff",
    } as never);
    const publicReq = await localRequest(payload, null);
    const unique = randomUUID();
    const category = await payload.create({
      collection: "article-categories",
      data: {
        active: true,
        slug: `article-category-${unique}`,
        slugLock: false,
        title: "دسته مقاله",
      },
      overrideAccess: false,
      req: staffReq,
      user: staffReq.user,
    });
    const draft = await payload.create({
      collection: "articles",
      data: {
        author: staff.id,
        category: category.id,
        content: {
          root: {
            children: [{
              children: [{
                detail: 0,
                format: 0,
                mode: "normal",
                style: "",
                text: "متن مقاله",
                type: "text",
                version: 1,
              }],
              direction: "rtl",
              format: "",
              indent: 0,
              textFormat: 0,
              textStyle: "",
              type: "paragraph",
              version: 1,
            }],
            direction: "rtl",
            format: "",
            indent: 0,
            type: "root",
            version: 1,
          },
        },
        excerpt: "خلاصه مقاله",
        slug: `article-${unique}`,
        slugLock: false,
        title: "مقاله آزمایشی",
      },
      draft: true,
      overrideAccess: false,
      req: staffReq,
      user: staffReq.user,
    });
    const hidden = await payload.find({
      collection: "articles",
      depth: 0,
      overrideAccess: false,
      req: publicReq,
      where: { id: { equals: draft.id, }, },
    });
    assert.equal(hidden.totalDocs, 0);
    const beforePublish = await payload.count({
      collection: "outbox-events",
      overrideAccess: true,
      req: staffReq,
      where: { aggregateId: { equals: String(draft.id), }, },
    });
    assert.equal(beforePublish.totalDocs, 0);

    const published = await payload.update({
      collection: "articles",
      data: { _status: "published", },
      id: draft.id,
      overrideAccess: false,
      req: staffReq,
      user: staffReq.user,
    });
    assert.ok(published.publishedAt);
    assert.equal(
      typeof published.publishedBy === "number"
        ? published.publishedBy
        : published.publishedBy?.id,
      staff.id,
    );
    const visible = await payload.find({
      collection: "articles",
      depth: 1,
      overrideAccess: false,
      req: publicReq,
      where: { id: { equals: draft.id, }, },
    });
    assert.equal(visible.totalDocs, 1);
    const events = await payload.find({
      collection: "outbox-events",
      depth: 0,
      overrideAccess: true,
      req: staffReq,
      where: { aggregateId: { equals: String(draft.id), }, },
    });
    assert.equal(events.totalDocs, 1);
    assert.deepEqual(events.docs[0]?.payload, {
      action: "created",
      affectedParents: [],
      entity: "content",
      id: String(draft.id),
      slug: draft.slug,
    });

    await payload.update({
      collection: "article-categories",
      data: { active: false, },
      id: category.id,
      overrideAccess: false,
      req: staffReq,
      user: staffReq.user,
    });
    const hiddenAfterCategoryDeactivation = await payload.find({
      collection: "articles",
      depth: 0,
      overrideAccess: false,
      req: publicReq,
      where: { id: { equals: draft.id, }, },
    });
    assert.equal(hiddenAfterCategoryDeactivation.totalDocs, 0);
    const staffVisible = await payload.find({
      collection: "articles",
      depth: 0,
      overrideAccess: false,
      req: staffReq,
      where: { id: { equals: draft.id, }, },
    });
    assert.equal(staffVisible.totalDocs, 1);
    await assert.rejects(contentHandlers.getArticle?.({
      errors: { NOT_FOUND: () => new Error("NOT_FOUND"), },
      input: { slug: draft.slug, },
      req: publicReq,
    } as never), /NOT_FOUND/u);
    const articleList = await contentHandlers.listArticles?.({
      input: { page: 1, pageSize: 10, },
      req: publicReq,
    } as never);
    assert.deepEqual(articleList?.items, []);

    const scheduledCategory = await payload.create({
      collection: "article-categories",
      data: {
        active: true,
        slug: `scheduled-category-${unique}`,
        slugLock: false,
        title: "دسته زمان‌بندی",
      },
      overrideAccess: false,
      req: staffReq,
      user: staffReq.user,
    });
    const scheduledDraft = await payload.create({
      collection: "articles",
      data: {
        author: staff.id,
        category: scheduledCategory.id,
        content: draft.content,
        excerpt: "خلاصه مقاله زمان‌بندی‌شده",
        slug: `scheduled-article-${unique}`,
        slugLock: false,
        title: "مقاله زمان‌بندی‌شده",
      },
      draft: true,
      overrideAccess: false,
      req: staffReq,
      user: staffReq.user,
    });
    const scheduledJob = await payload.jobs.queue({
      input: {
        doc: { relationTo: "articles", value: scheduledDraft.id, },
        type: "publish",
        user: staff.id,
      },
      overrideAccess: true,
      queue: "default",
      req: staffReq,
      task: "schedulePublish",
      waitUntil: new Date(Date.now() - 1_000),
    });
    assert.equal(scheduledJob.queue, "default");
    await payload.jobs.run({
      limit: 1,
      overrideAccess: true,
      queue: "default",
      req: staffReq,
      sequential: true,
    });
    const scheduledPublished = await payload.findByID({
      collection: "articles",
      depth: 0,
      id: scheduledDraft.id,
      overrideAccess: false,
      req: publicReq,
    });
    assert.equal(scheduledPublished._status, "published");
    assert.ok(scheduledPublished.publishedAt);
    assert.equal(
      typeof scheduledPublished.publishedBy === "number"
        ? scheduledPublished.publishedBy
        : scheduledPublished.publishedBy?.id,
      staff.id,
    );
    const scheduledEvents = await payload.find({
      collection: "outbox-events",
      depth: 0,
      overrideAccess: true,
      req: staffReq,
      where: { aggregateId: { equals: String(scheduledDraft.id), }, },
    });
    assert.equal(scheduledEvents.totalDocs, 1);
    assert.deepEqual(scheduledEvents.docs[0]?.payload, {
      action: "created",
      affectedParents: [],
      entity: "content",
      id: String(scheduledDraft.id),
      slug: scheduledDraft.slug,
    });
  } finally {
    if (payload) await closePayload(payload);
    if (created) await admin.query(`DROP DATABASE "${databaseName}"`);
    await admin.end();
  }
});
