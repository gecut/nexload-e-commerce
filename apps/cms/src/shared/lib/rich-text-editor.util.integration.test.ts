import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const textWith = (tag: string) => ({
  root: {
    children: [{
      children: [{ detail: 0, format: 0, mode: "normal", style: "", text: "تیتر", type: "text", version: 1 }],
      direction: "rtl" as const,
      format: "" as const,
      indent: 0,
      tag,
      type: "heading",
      version: 1,
    }],
    direction: "rtl" as const,
    format: "" as const,
    indent: 0,
    type: "root",
    version: 1,
  },
});

type HeadingText = { root: { children: { tag?: unknown }[] } } | null | undefined;

const sizesOf = (text: unknown) => (text as HeadingText)?.root.children.map(({ tag }) => tag);

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const context = { skipRevalidate: true } as const;

  test("an article with an old size of heading is published after a change of its title only", async () => {
    const mark = randomUUID();
    const category = await payload.create({
      collection: "article-categories",
      context,
      data: { active: true, slug: mark, title: `دسته ${mark}` },
      overrideAccess: true,
    });
    const { id } = await payload.create({
      collection: "articles",
      context,
      data: {
        _status: "published",
        category: category.id,
        content: textWith("h2"),
        excerpt: "خلاصه",
        slug: mark,
        title: `مقاله ${mark}`,
      },
      overrideAccess: true,
    });

    try {
      const { docs: [version] } = await payload.findVersions({
        collection: "articles",
        depth: 0,
        overrideAccess: true,
        where: { parent: { equals: id } },
      });

      assert.ok(version);
      // Past the hooks, as the editor before this one stored it.
      await payload.db.updateOne({ collection: "articles", data: { content: textWith("h4") }, id });
      await payload.db.updateVersion({
        collection: "articles",
        id: version.id,
        versionData: {
          createdAt: version.createdAt,
          parent: id,
          updatedAt: version.updatedAt,
          version: { ...version.version, content: textWith("h4") },
        },
      } as unknown as Parameters<typeof payload.db.updateVersion>[0]);
      const stored = await payload.findByID({ collection: "articles", draft: true, id, overrideAccess: true });

      assert.deepEqual(sizesOf(stored.content), ["h4"]);

      const published = await payload.update({
        collection: "articles",
        context,
        data: { _status: "published", title: `مقاله دیگر ${mark}` },
        id,
        overrideAccess: true,
      });

      assert.equal(published.title, `مقاله دیگر ${mark}`);
      assert.deepEqual(sizesOf(published.content), ["h3"]);
    } finally {
      await payload.delete({ collection: "articles", context, id, overrideAccess: true });
      await payload.delete({ collection: "article-categories", context, id: category.id, overrideAccess: true });
    }
  });
}
