import assert from "node:assert/strict";
import test from "node:test";

import {
  commerceCollections,
  commerceGlobals,
} from "../payload.config";

import type { Field } from "payload";

const persianText = /[\u0600-\u06ff]/u;

function assertPersianLabel(
  label: unknown,
  path: string,
) {
  assert.notEqual(label, undefined, `${path} باید label داشته باشد`);
  if (typeof label === "string") {
    assert.match(label, persianText, `${path} باید فارسی باشد`);
    return;
  }
  if (label && typeof label === "object") {
    assert.match(
      Object.values(label).join(" "),
      persianText,
      `${path} باید ترجمه فارسی داشته باشد`,
    );
  }
}

function auditFields(fields: Field[], parent: string) {
  for (const field of fields) {
    const path = "name" in field && field.name
      ? `${parent}.${field.name}`
      : `${parent}.${field.type}`;
    const admin = "admin" in field
      ? field.admin as { disabled?: boolean; hidden?: boolean } | undefined
      : undefined;
    const isHidden = (
      "hidden" in field && field.hidden === true
    ) || (
      admin?.hidden === true || admin?.disabled === true
    );
    if ("name" in field && field.name && !isHidden) {
      assertPersianLabel(field.label, path);
    }
    if (isHidden) continue;
    if (field.type === "select") {
      for (const option of field.options) {
        assertPersianLabel(
          typeof option === "string" ? undefined : option.label,
          `${path}.${typeof option === "string" ? option : option.value}`,
        );
      }
    }
    if ("fields" in field && Array.isArray(field.fields)) {
      auditFields(field.fields, path);
    }
    if (field.type === "tabs") {
      for (const [index, tab] of field.tabs.entries()) {
        if ("fields" in tab) auditFields(tab.fields, `${path}.tab-${index}`);
      }
    }
  }
}

test("all collections and globals expose Persian admin metadata", () => {
  assert.equal(commerceCollections.length, 38);
  assert.equal(commerceGlobals.length, 2);
  for (const slug of [
    "article-categories",
    "articles",
    "discount-categories",
    "discount-products",
    "notification-deliveries",
    "notifications",
    "pricing-tier-prices",
    "pricing-tiers",
  ]) {
    const collection = commerceCollections.find((item) => item.slug === slug);
    assert.ok(collection, `${slug} باید در پیکربندی Payload ثبت شده باشد`);
    assertPersianLabel(collection.labels?.singular, `${slug}.singular`);
    assertPersianLabel(collection.labels?.plural, `${slug}.plural`);
  }

  for (const collection of commerceCollections) {
    assertPersianLabel(collection.labels?.singular, `${collection.slug}.singular`);
    assertPersianLabel(collection.labels?.plural, `${collection.slug}.plural`);
    assert.match(
      String(collection.admin?.description ?? ""),
      persianText,
      `${collection.slug} باید توضیح فارسی داشته باشد`,
    );
    auditFields(collection.fields, collection.slug);
  }

  for (const global of commerceGlobals) {
    assertPersianLabel(global.label, global.slug);
    assert.match(
      String(global.admin?.description ?? ""),
      persianText,
      `${global.slug} باید توضیح فارسی داشته باشد`,
    );
    auditFields(global.fields, global.slug);
  }
});
