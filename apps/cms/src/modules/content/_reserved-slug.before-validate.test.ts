import type { CollectionBeforeValidateHook } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { legalPageKeys } from "@repo/schema/content/legal-pages";

import { Products } from "@/modules/catalog";

import { Articles } from "./article.collection";
import { Pages } from "./page.collection";

/** Saves a document with this slug as far as the hooks before the validation, and gives the slug that is left. */
async function save(collection: { hooks?: { beforeValidate?: CollectionBeforeValidateHook[] } }, slug: string | undefined) {
  for (const hook of collection.hooks?.beforeValidate ?? []) {
    await hook({ data: { slug, }, } as unknown as Parameters<CollectionBeforeValidateHook>[0],);
  }

  return slug;
}

const refusal = { message: "این لینک برای یکی از صفحه‌های اصلی سایت است. لینک دیگری وارد کنید.", status: 400, };

for (const [name, collection, reserved] of [
  ["a page", Pages, ["shop", "blogs", ...legalPageKeys]],
  ["a product", Products, ["results", "page", "c"]],
  ["an article", Articles, ["results", "page"]],
] as const) {
  test(`${name} cannot take the link of a page of the storefront, however it is typed`, async () => {
    for (const slug of [...reserved, ...reserved.map((link,) => ` ${link.toUpperCase()} `,),]) {
      await assert.rejects(save(collection, slug,), refusal,);
    }
  },);

  test(`${name} takes every other link`, async () => {
    for (const slug of ["our-story", "results-2026", "کلاه", undefined,]) {
      assert.equal(await save(collection, slug,), slug,);
    }
  },);
}
