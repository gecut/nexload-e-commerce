import assert from "node:assert/strict";
import test from "node:test";

type ArticleCollectionModule = typeof import("./article.collection");
type CategoryCollectionModule = typeof import("./article-category.collection");

async function loadCollections() {
  const [articleModule, categoryModule] = await Promise.all([
    import("./article.collection").catch(() => null),
    import("./article-category.collection").catch(() => null),
  ]);
  assert.ok(articleModule, "article collection must exist");
  assert.ok(categoryModule, "article category collection must exist");
  return {
    Articles: (articleModule as ArticleCollectionModule).Articles,
    ArticleCategories: (categoryModule as CategoryCollectionModule).ArticleCategories,
  };
}

function fieldNames(fields: NonNullable<import("payload").CollectionConfig["fields"]>) {
  return fields.flatMap((field) => "name" in field ? [field.name] : []);
}

test("article collections compile canonical fields and native Payload drafts", async () => {
  const { ArticleCategories, Articles, } = await loadCollections();

  assert.deepEqual(fieldNames(ArticleCategories.fields), [
    "title", "slug", "slugLock", "description", "active",
  ]);
  assert.deepEqual(fieldNames(Articles.fields), [
    "category", "title", "slug", "slugLock", "excerpt", "content",
    "featuredImage", "author", "publishedAt", "publishedBy", "seoTitle",
    "seoDescription",
  ]);
  assert.equal(fieldNames(Articles.fields).includes("status"), false);
  const category = Articles.fields.find(
    (field) => "name" in field && field.name === "category",
  );
  const content = Articles.fields.find(
    (field) => "name" in field && field.name === "content",
  );
  const publishedAt = Articles.fields.find(
    (field) => "name" in field && field.name === "publishedAt",
  );
  assert.ok(category && "required" in category && category.required);
  assert.ok(content && "editor" in content && content.editor);
  assert.ok(publishedAt && "index" in publishedAt && publishedAt.index);
  assert.deepEqual(Articles.versions, {
    drafts: {
      autosave: true,
      schedulePublish: true,
    },
    maxPerDoc: 100,
  });
});

test("public article reads are published-only and categories are active-only", async () => {
  const { ArticleCategories, Articles, } = await loadCollections();
  const articleRead = Articles.access?.read;
  const categoryRead = ArticleCategories.access?.read;
  assert.equal(typeof articleRead, "function");
  assert.equal(typeof categoryRead, "function");

  assert.deepEqual(await articleRead?.({ req: { user: null, }, } as never), {
    and: [
      { _status: { equals: "published", }, },
      { "category.active": { equals: true, }, },
    ],
  });
  assert.deepEqual(await categoryRead?.({ req: { user: null, }, } as never), {
    active: { equals: true, },
  });
  const contentService = {
    active: true,
    collection: "service-accounts",
    id: 10,
    scopes: ["content:read"],
  };
  assert.equal(await articleRead?.({ req: { user: contentService, }, } as never), true);
  assert.equal(await categoryRead?.({ req: { user: contentService, }, } as never), true);
});
