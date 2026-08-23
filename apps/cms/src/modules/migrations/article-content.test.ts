import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const migration = new URL(
  "../../migrations/20260823_132641_article_content.ts",
  import.meta.url,
);

test("article migration adds categories, native drafts, relationships and indexes", async () => {
  const source = await readFile(migration, "utf8").catch(() => "");

  assert.match(source, /CREATE TABLE "article_categories"/u);
  assert.match(source, /CREATE TABLE "articles"/u);
  assert.match(source, /CREATE TABLE "_articles_v"/u);
  assert.match(source, /enum_articles_status/u);
  assert.match(source, /articles_category_id_article_categories_id_fk/u);
  assert.match(source, /articles_featured_image_id_media_id_fk/u);
  assert.match(source, /articles_author_id_staff_id_fk/u);
  assert.match(source, /articles_published_by_id_staff_id_fk/u);
  assert.match(source, /article_categories_slug_idx/u);
  assert.match(source, /articles_slug_idx/u);
  assert.match(source, /articles_published_at_idx/u);
  assert.match(source, /payload_locked_documents_rels_articles_id/u);
});

test("article migration has no destructive down path", async () => {
  const source = await readFile(migration, "utf8").catch(() => "");
  const down = source.slice(source.indexOf("export async function down"));

  assert.doesNotMatch(down, /DROP TABLE/u);
  assert.match(down, /no destructive down migration/iu);
});
