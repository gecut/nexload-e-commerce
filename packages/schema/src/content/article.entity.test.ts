import assert from "node:assert/strict";
import { describe, it } from "node:test";

import * as schemaExports from "../index";
import { articleCategoryEntity } from "./article-category.entity";
import { articleEntity } from "./article.entity";

describe(
  "article entities", () => {
    it(
      "exports the canonical article and article-category entities", () => {
        const exportsByName: Readonly<Record<string, unknown>> = schemaExports;

        assert.ok(exportsByName.articleCategoryEntity);
        assert.ok(exportsByName.articleEntity);
      }
    );

    it(
      "keeps article-category values and compiled field order stable", () => {
        assert.equal(
          articleCategoryEntity.fields.title.schema.parse("  راهنما  "), "راهنما"
        );
        assert.equal(
          articleCategoryEntity.fields.description.schema.safeParse(null).success, true
        );
        assert.equal(
          articleCategoryEntity.fields.active.schema.safeParse("true").success, false
        );

        const fields = articleCategoryEntity.payload.all();
        assert.deepEqual(
          fields.map((compiledField) => (
            "name" in compiledField ? compiledField.name : compiledField.type
          )), [
            "title",
            "slug",
            "slugLock",
            "description",
            "active"
          ]
        );
        const active = fields.find((field) => (
          "name" in field && field.name === "active"
        ));
        assert.ok(active && "defaultValue" in active);
        assert.equal(
          active.defaultValue, true
        );
      }
    );

    it(
      "requires an article category and preserves canonical relationship identifiers", () => {
        assert.equal(
          articleEntity.fields.category.schema.safeParse(12).success, true
        );
        assert.equal(
          articleEntity.fields.category.schema.safeParse({ id: 12, }).success, false
        );
        assert.equal(
          articleEntity.fields.featuredImage.schema.safeParse(null).success, true
        );
        assert.equal(
          articleEntity.fields.author.schema.safeParse(null).success, true
        );
        assert.equal(
          articleEntity.fields.publishedAt.schema.safeParse("2026-08-23T06:30:00.000Z").success, true
        );
        assert.equal(
          articleEntity.fields.seoTitle.schema.safeParse("x".repeat(71)).success, false
        );
      }
    );

    it(
      "keeps article fields ordered and content required without a custom status", () => {
        const fields = articleEntity.payload.all();
        assert.deepEqual(
          fields.map((compiledField) => (
            "name" in compiledField ? compiledField.name : compiledField.type
          )), [
            "category",
            "title",
            "slug",
            "slugLock",
            "excerpt",
            "content",
            "featuredImage",
            "author",
            "publishedAt",
            "publishedBy",
            "seoTitle",
            "seoDescription"
          ]
        );
        assert.equal(
          fields.some((field) => "name" in field && field.name === "status"), false
        );

        const category = fields.find((field) => (
          "name" in field && field.name === "category"
        ));
        const content = fields.find((field) => (
          "name" in field && field.name === "content"
        ));
        assert.ok(category && "required" in category);
        assert.equal(
          category.required, true
        );
        assert.ok(content && "required" in content);
        assert.equal(
          content.required, true
        );
      }
    );
  }
);
