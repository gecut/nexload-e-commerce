import type { Payload } from "payload";

import assert from "node:assert/strict";
import test, { after, mock } from "node:test";

import { sql } from "@payloadcms/db-postgres";
import { defaultHomeSections } from "@repo/schema/content/home-sections-rules";

import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const slug = "home-page";
  const { revalidator } = await import("@/modules/integration");
  const sent: { tags: string[] }[] = [];

  // The storefront, which keeps what it was told to forget.
  mock.method(globalThis, "fetch", (_url: unknown, init?: RequestInit) => {
    sent.push(JSON.parse(String(init?.body)) as { tags: string[] });

    return Promise.resolve(new Response(null, { status: 200 }));
  });

  const clear = async () => {
    await database.db.deleteVersions({ globalSlug: slug, where: {} } as never);
    await database.db.drizzle.execute(sql`DELETE FROM home_page`);
  };

  after(async () => {
    mock.restoreAll();
    await clear();
  });

  const sections = defaultHomeSections.map((section) => ({ ...section }));

  /** The tags that leave the CMS because of this save. */
  const tagsOf = async (heroVariant: "compact" | "full", save: { autosave?: true; draft?: true }) => {
    sent.length = 0;
    await database.updateGlobal({
      data: { _status: save.draft ? "draft" : "published", heroVariant, sections },
      overrideAccess: true,
      slug,
      ...save,
    });
    await revalidator.flush();

    return sent.flatMap(({ tags }) => tags).toSorted();
  };

  test("only a publish tells the storefront to read the home page again", async () => {
    await clear();

    assert.deepEqual(await tagsOf("compact", { draft: true }), [], "a draft of a page that was never published");
    assert.deepEqual(await tagsOf("compact", { autosave: true, draft: true }), [], "its automatic save");
    assert.deepEqual(await tagsOf("full", {}), ["content", "global:home-page"], "the publish");
    assert.deepEqual(await tagsOf("compact", { draft: true }), [], "a draft over the published page");
    assert.deepEqual(await tagsOf("full", { autosave: true, draft: true }), [], "its automatic save");
    assert.deepEqual(await tagsOf("compact", {}), ["content", "global:home-page"], "the next publish");
  });
}
