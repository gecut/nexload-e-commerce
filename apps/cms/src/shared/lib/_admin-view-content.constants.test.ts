import assert from "node:assert/strict";
import test from "node:test";

import { formOutline, pagesOf } from "../../../test/admin-form";
import configPromise from "../../payload.config";

const { adminOf, collection, fieldOf } = pagesOf(await configPromise);

// Appendix A of the design.
const outlines = {
  "article-categories": [{ sidebar: ["active"] }, "title", "description", "slug"],
  articles: [
    { sidebar: ["category", "author", "publishedAt", "publishedBy"] },
    { متن: ["title", "excerpt", "featuredImage", "content"] },
    { "لینک و گوگل": ["slug", "seoTitle", "seoDescription"] },
  ],
  faqs: [{ sidebar: ["published", "sortOrder"] }, "question", "answer", "category"],
  pages: [
    { متن: ["title", "content"] },
    { "لینک و گوگل": ["slug", "seoTitle", "seoDescription"] },
  ],
};

for (const [slug, expected] of Object.entries(outlines)) {
  test(`the page of ${slug} has the order of the design`, () => {
    // Payload adds the state of a publication by itself, after the entries.
    const fields = collection(slug).fields.filter((field) => !("name" in field && field.name === "_status"));

    assert.deepEqual(formOutline(fields), expected);
  });
}

// Appendix B, with the search fields and the sorts of before.
const lists = {
  "article-categories": { columns: ["title", "active", "updatedAt"], search: ["title", "slug"], sort: "title" },
  articles: {
    columns: ["title", "_status", "category", "publishedAt"],
    search: ["title", "slug", "excerpt"],
    sort: "-publishedAt",
  },
  faqs: { columns: ["question", "published", "category"], search: ["question"], sort: "sortOrder" },
  pages: { columns: ["title", "_status", "updatedAt"], search: ["title", "slug"], sort: "-updatedAt" },
};

for (const [slug, { columns, search, sort }] of Object.entries(lists)) {
  test(`the list of ${slug} has the columns, the search and the sort of the design`, () => {
    const { admin, defaultSort } = collection(slug);

    assert.deepEqual(admin?.defaultColumns, columns);
    assert.deepEqual(admin.listSearchableFields, search);
    assert.equal(defaultSort, sort);
    assert.deepEqual(admin.pagination, { defaultLimit: 25, limits: [25, 50, 100] });
  });
}

test("nobody types when and by whom an article was published, not even for many at once", () => {
  for (const name of ["publishedAt", "publishedBy"]) {
    const admin = adminOf("articles", name);

    assert.equal(admin?.readOnly, true, name);
    assert.equal(admin.disableBulkEdit, true, name);
  }
  assert.equal(fieldOf("articles", "publishedAt").index, true);
});

test("the publish time of a page is stored, but stands nowhere in the panel", () => {
  const admin = adminOf("pages", "publishedAt");

  for (const option of ["disableBulkEdit", "disabled", "disableListColumn", "disableListFilter", "hidden"]) {
    assert.equal(admin?.[option], true, option);
  }
});

test("an article still saves itself and keeps the setting for a later publication", () => {
  const { versions } = collection("articles");

  assert.ok(typeof versions === "object" && typeof versions.drafts === "object");
  assert.ok(versions.drafts.autosave);
  // Its menu is hidden by the theme. Without the setting a database enum would change.
  assert.equal(versions.drafts.schedulePublish, true);
});
