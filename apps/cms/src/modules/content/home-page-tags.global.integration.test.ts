import type { Payload } from "payload";

import assert from "node:assert/strict";
import test, { after } from "node:test";

import { sql } from "@payloadcms/db-postgres";
import { defaultHomeSections } from "@repo/schema/content/home-sections-rules";

import { integrationPayload } from "../../../test/integration";
import { storefrontMessages } from "../../../test/storefront-fixtures";

const payload = await integrationPayload();

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const slug = "home-page";
  const { revalidator } = await import("@/modules/integration");

  const clear = async () => {
    await database.db.deleteVersions({ globalSlug: slug, where: {} } as never);
    await database.db.drizzle.execute(sql`DELETE FROM home_page`);
  };

  after(clear);

  const sections = defaultHomeSections.map((section) => ({ ...section }));

  /** Saves the page and gives the tags that leave the CMS because of it. */
  const tagsOf = async (sent: string[][], heroVariant: "compact" | "full", save: { autosave?: true; draft?: true }) => {
    sent.length = 0;
    await database.updateGlobal({
      data: { _status: save.draft ? "draft" : "published", heroVariant, sections },
      overrideAccess: true,
      slug,
      ...save,
    });
    await revalidator.flush();

    return sent.flat();
  };

  test("only a publish tells the storefront to read the home page again", async (t) => {
    const sent = await storefrontMessages(t);

    await clear();

    assert.deepEqual(await tagsOf(sent, "compact", { draft: true }), [], "a draft of a page that was never published");
    assert.deepEqual(await tagsOf(sent, "compact", { autosave: true, draft: true }), [], "its automatic save");
    assert.deepEqual(await tagsOf(sent, "full", {}), ["global:home-page"], "the publish");
    assert.deepEqual(await tagsOf(sent, "compact", { draft: true }), [], "a draft over the published page");
    assert.deepEqual(await tagsOf(sent, "full", { autosave: true, draft: true }), [], "its automatic save");
    assert.deepEqual(await tagsOf(sent, "compact", {}), ["global:home-page"], "the next publish");
  });
}
