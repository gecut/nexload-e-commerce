import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { createFixtureStaff } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const context = { skipRevalidate: true, } as const;
  const publishedAt = "2026-12-01T08:00:00.000Z";
  const content = {
    root: {
      children: [
        {
          children: [{ text: "متن آزمایشی", type: "text", version: 1, }],
          direction: null,
          format: "" as const,
          indent: 0,
          type: "paragraph",
          version: 1,
        }
      ],
      direction: null,
      format: "" as const,
      indent: 0,
      type: "root",
      version: 1,
    },
  };

  test("the copy of a published article is unpublished, and its link follows a new title", async () => {
    const id = randomUUID();
    const user = { ...await createFixtureStaff(payload, "employee"), collection: "staff", } as const;
    const category = await payload.create({
      collection: "article-categories",
      context,
      data: { slug: `دسته-${id}`, slugLock: true, title: `دسته ${id}`, },
      overrideAccess: true,
    });
    const source = await payload.create({
      collection: "articles",
      context,
      data: {
        _status: "published",
        category: category.id,
        content,
        excerpt: "خلاصه",
        // Typed by hand. That choice belongs to this article, not to its copy.
        slug: `winter-cap-${id}`,
        slugLock: false,
        title: `کلاه زمستانی ${id}`,
      },
      overrideAccess: true,
      user,
    });

    assert.equal(source.slug, `winter-cap-${id}`);
    assert.ok(source.publishedAt);
    assert.ok(source.publishedBy);

    // The same call as the button of the panel.
    const copy = await payload.duplicate({
      id: source.id,
      collection: "articles",
      context,
      data: { _status: "draft", },
      depth: 0,
      draft: true,
      overrideAccess: true,
      user,
    });

    assert.equal(copy.publishedAt ?? null, null);
    assert.equal(copy.publishedBy ?? null, null);

    const renamed = await payload.update({
      id: copy.id,
      collection: "articles",
      context,
      // The panel sends the stored link and its lock with every save.
      data: { slug: copy.slug, slugLock: copy.slugLock, title: `کلاه تابستانی ${id}`, },
      draft: true,
      overrideAccess: true,
      user,
    });

    assert.equal(renamed.slug, `کلاه-تابستانی-${id}`);

    for (const article of [copy, source]) {
      await payload.delete({ id: article.id, collection: "articles", context, overrideAccess: true, });
    }
    await payload.delete({ id: category.id, collection: "article-categories", context, overrideAccess: true, });
    await payload.delete({ id: user.id, collection: "staff", context, overrideAccess: true, });
  });

  // The bulk edit sends only the fields that change. The link of an unpublished article follows its title, but not this one.
  test("a save that sends only a new title keeps a link typed by hand", async () => {
    const id = randomUUID();
    const draft = await payload.create({
      collection: "articles",
      context,
      data: { _status: "draft", slug: `winter-cap-${id}`, slugLock: false, title: `کلاه زمستانی ${id}`, },
      draft: true,
      overrideAccess: true,
    });
    const renamed = await payload.update({
      id: draft.id,
      collection: "articles",
      context,
      data: { title: `کلاه تابستانی ${id}`, },
      draft: true,
      overrideAccess: true,
    });

    assert.equal(renamed.title, `کلاه تابستانی ${id}`);
    assert.equal(renamed.slug, `winter-cap-${id}`);
    assert.equal(renamed.slugLock, false);

    await payload.delete({ id: draft.id, collection: "articles", context, overrideAccess: true, });
  });

  test("the copy of a page has no publish time", async () => {
    const id = randomUUID();
    const source = await payload.create({
      collection: "pages",
      context,
      data: { _status: "published", content, publishedAt, slug: `صفحه-${id}`, slugLock: true, title: `صفحه ${id}`, },
      overrideAccess: true,
    });
    const copy = await payload.duplicate({
      id: source.id,
      collection: "pages",
      context,
      data: { _status: "draft", },
      draft: true,
      overrideAccess: true,
    });

    assert.equal(source.publishedAt, publishedAt);
    assert.equal(copy.publishedAt ?? null, null);

    for (const page of [copy, source]) {
      await payload.delete({ id: page.id, collection: "pages", context, overrideAccess: true, });
    }
  });
}
