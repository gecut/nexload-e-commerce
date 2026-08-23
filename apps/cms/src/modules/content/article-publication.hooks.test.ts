import assert from "node:assert/strict";
import test from "node:test";

type PublicationModule = typeof import("./article-publication.hooks");

async function loadPublicationModule(): Promise<PublicationModule> {
  const importedHooks = await import("./article-publication.hooks").catch(() => null);
  assert.ok(importedHooks, "article publication hooks must exist");
  return importedHooks;
}

test("publication transition stamps its staff actor without changing draft metadata", async () => {
  const { prepareArticlePublication, } = await loadPublicationModule();
  const now = "2026-08-23T10:00:00.000Z";

  assert.deepEqual(prepareArticlePublication({
    actor: { collection: "staff", id: 42, },
    data: { _status: "published", },
    now,
    originalDoc: { _status: "draft", publishedAt: null, publishedBy: null, },
  }), {
    _status: "published",
    publishedAt: now,
    publishedBy: 42,
  });

  assert.deepEqual(prepareArticlePublication({
    actor: { collection: "staff", id: 42, },
    data: { title: "پیش‌نویس تازه", },
    now,
    originalDoc: { _status: "draft", publishedAt: null, publishedBy: null, },
  }), { title: "پیش‌نویس تازه", });
});

test("published edits preserve publication audit and only public transitions invalidate cache", async () => {
  const {
    prepareArticlePublication,
    resolveArticleInvalidation,
  } = await loadPublicationModule();
  const originalDoc = {
    _status: "published" as const,
    id: 17,
    publishedAt: "2026-08-20T09:00:00.000Z",
    publishedBy: 3,
    slug: "article-slug",
  };

  assert.deepEqual(prepareArticlePublication({
    actor: { collection: "staff", id: 42, },
    data: { _status: "published", title: "ویرایش", },
    now: "2026-08-23T10:00:00.000Z",
    originalDoc,
  }), { _status: "published", title: "ویرایش", });

  assert.deepEqual(resolveArticleInvalidation({
    doc: originalDoc,
    previousDoc: originalDoc,
  }), {
    action: "updated",
    affectedParents: [],
    entity: "content",
    id: "17",
    slug: "article-slug",
  });
  assert.deepEqual(resolveArticleInvalidation({
    doc: { ...originalDoc, _status: "draft", },
    previousDoc: originalDoc,
  }), {
    action: "deleted",
    affectedParents: [],
    entity: "content",
    id: "17",
    slug: "article-slug",
  });
  assert.equal(resolveArticleInvalidation({
    doc: { ...originalDoc, _status: "draft", },
    previousDoc: { ...originalDoc, _status: "draft", },
  }), null);
});
