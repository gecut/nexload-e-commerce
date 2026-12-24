import assert from "node:assert/strict";
import test from "node:test";

import { prepareArticlePublication } from "./article-publication.before-change";

const firstPublication = "2026-12-01T08:00:00.000Z";
const now = "2026-12-24T08:00:00.000Z";
const editor = { collection: "staff", id: 7, };

test("the first publication stores its time and the person", () => {
  const stored = { _status: "draft" as const, publishedAt: null, publishedBy: null, };

  assert.deepEqual(
    prepareArticlePublication({ actor: editor, data: { _status: "published", }, now, originalDoc: stored, }),
    { _status: "published", publishedAt: now, publishedBy: 7, }
  );
});

// The link of an article stops following the title as soon as `publishedAt` is stored (`articleEntity`).
test("an article that is taken off the site keeps the time of its publication", () => {
  const stored = { _status: "published" as const, publishedAt: firstPublication, publishedBy: { id: 7, }, };

  assert.deepEqual(
    prepareArticlePublication({ actor: { collection: "staff", id: 9, }, data: { _status: "draft", publishedAt: null, publishedBy: null, }, now, originalDoc: stored, }),
    { _status: "draft", publishedAt: firstPublication, publishedBy: 7, }
  );
});
