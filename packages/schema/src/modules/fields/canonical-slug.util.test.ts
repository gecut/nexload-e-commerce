import type { FieldHookArgs, TextField } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { defineEntity } from "@nexload-sdk/payload-schema";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { categoryEntity } from "../catalog/category.entity";
import { productEntity } from "../catalog/product.entity";
import { tagEntity } from "../catalog/tag.entity";
import { articleCategoryEntity } from "../content/article-category.entity";
import { articleEntity } from "../content/article.entity";
import { pageEntity } from "../content/page.entity";
import { canonicalSlug } from "./canonical-slug.util";

const linkEntity = defineEntity({ name: "Link", fields: canonicalSlug({ overrides: { slug: { required: true, }, }, }), });
const defaultSlug = payloadFields(linkEntity).field("slug") as TextField;
const articleSlug = payloadFields(articleEntity).field("slug") as TextField;

const winter = "کلاه زمستانی";
const summer = "کلاه تابستانی";
const stored = { publishedAt: null, slug: "کلاه-زمستانی", slugLock: true, title: winter, };

const req = { locale: "fa", payload: { config: {}, }, t: (key: string) => key, };

// Runs the hooks and the check the way Payload does, but without a collection: then no database is asked for a taken slug.
async function save (
  field: TextField,
  data: Record<string, unknown>,
  originalDoc?: Record<string, unknown>
): Promise<unknown> {
  const operation = originalDoc ? "update" : "create";
  let value = data[field.name];

  for (const hook of field.hooks?.beforeValidate ?? []) {
    value = await hook({
      data,
      field,
      operation,
      originalDoc,
      previousSiblingDoc: originalDoc,
      req,
      siblingData: data,
      value,
    } as unknown as FieldHookArgs);
  }

  // Payload checks no draft, so staff can store unfinished work.
  if (data._status === "draft") return value;

  const validate = field.validate as (value: unknown, options: unknown) => Promise<string | true>;
  const answer = await validate(value, { ...field, data, operation, req, siblingData: data, });

  if (answer !== true) throw new Error(`refused: ${answer}`);

  return value;
}

test("a new document builds its link from the title", async () => {
  assert.equal(await save(defaultSlug, { slugLock: true, title: winter, }), "کلاه-زمستانی");
});

test("a new title keeps the link of a stored document", async () => {
  assert.equal(await save(defaultSlug, { ...stored, title: summer, }, stored), "کلاه-زمستانی");
});

test("the link of an article follows the title until the first publication", async () => {
  assert.equal(await save(articleSlug, { ...stored, title: summer, }, stored), "کلاه-تابستانی");
});

test("the link of an article that was published once stays", async () => {
  const published = { ...stored, publishedAt: "2026-12-01T08:00:00.000Z", };

  assert.equal(await save(articleSlug, { ...published, title: summer, }, published), "کلاه-زمستانی");
});

test("a save that sends only the title keeps the link, as the bulk edit does", async () => {
  const published = { ...stored, publishedAt: "2026-12-01T08:00:00.000Z", };

  assert.equal(await save(defaultSlug, { title: summer, }, stored), "کلاه-زمستانی");
  assert.equal(await save(articleSlug, { title: summer, }, published), "کلاه-زمستانی");
});

test("a rule that is passed as undefined does not switch the stable link off", async () => {
  const { slug, } = canonicalSlug({ regenerateOnSourceChange: undefined, });
  const field = payloadFields(defineEntity({ name: "Unset", fields: { slug, }, })).field("slug") as TextField;

  assert.equal(await save(field, { ...stored, title: summer, }, stored), "کلاه-زمستانی");
});

const emptied = { ...stored, slug: "", slugLock: false, };

for (const [rule, slugField] of [["the default rule", defaultSlug], ["the rule of articles", articleSlug]] as const) {
  test(`${rule}: an emptied link does not stop the save of a draft, but it stops the publication`, async () => {
    assert.equal(await save(slugField, { ...emptied, _status: "draft", }, stored), null);
    await assert.rejects(save(slugField, { ...emptied, _status: "published", }, stored), /^Error: refused: /u);
    await assert.rejects(save(slugField, emptied, stored), /^Error: refused: /u, "a collection without drafts");
  });

  test(`${rule}: a title without letters gives a draft no link, and the next title builds it`, async () => {
    const wordless = { _status: "draft", publishedAt: null, slug: null, slugLock: true, title: "!!!", };

    assert.equal(await save(slugField, { _status: "draft", slugLock: true, title: "!!!", }), null);
    assert.equal(await save(slugField, { ...wordless, title: "؟", }, wordless), null);
    assert.equal(await save(slugField, { ...wordless, title: winter, }, wordless), "کلاه-زمستانی");
  });
}

test("an article that was never published keeps its link with a title without letters", async () => {
  assert.equal(await save(articleSlug, { ...stored, _status: "draft", title: "!!!", }, stored), "کلاه-زمستانی");
});

// Saving a draft skips the validation, so a document can be stored before it has a title.
const untitled = { publishedAt: null, slug: null, slugLock: true, title: null, };

for (const [rule, slugField] of [["the default rule", defaultSlug], ["the rule of articles", articleSlug]] as const) {
  test(`${rule}: a document first saved without a title gets its link from the first title`, async () => {
    assert.equal(await save(slugField, { ...untitled, title: winter, }, untitled), "کلاه-زمستانی");
  });
}

test("a link with another field name follows the title while it is empty, and then stays", async () => {
  const entity = defineEntity({ name: "Handle", fields: { handle: canonicalSlug({ name: "handle", }).slug, }, });
  const handle = payloadFields(entity).field("handle") as TextField;
  const before = { handle: null, handleLock: true, title: null, };
  const after = { handle: "کلاه-زمستانی", handleLock: true, title: winter, };

  assert.equal(await save(handle, { ...before, title: winter, }, before), "کلاه-زمستانی");
  assert.equal(await save(handle, { ...after, title: summer, }, after), "کلاه-زمستانی");
});

test("a link typed by hand is kept", async () => {
  assert.equal(await save(defaultSlug, { ...stored, slug: "My Cap", slugLock: false, }, stored), "My-Cap");
});

for (const entity of [articleEntity, pageEntity]) {
  test(`${entity.name}: nobody can type the publish time`, () => {
    const publishedAt = payloadFields(entity).all()
      .find((field) => "name" in field && field.name === "publishedAt");

    assert.equal(publishedAt?.type, "date");
    assert.equal(publishedAt.admin?.readOnly, true);
  });
}

const staysHelp = "با تغییر لینک، لینک قبلی کار نمی‌کند.";
const followsHelp = "تا اولین انتشار از عنوان ساخته می‌شود و بعد ثابت می‌ماند. با تغییر لینک، لینک قبلی کار نمی‌کند.";
const screens = [
  { fields: payloadFields(productEntity).all(), help: staysHelp, label: "لینک صفحه", screen: productEntity.name, },
  { fields: payloadFields(categoryEntity).all(), help: staysHelp, label: "لینک صفحه", screen: categoryEntity.name, },
  { fields: payloadFields(tagEntity).all(), help: staysHelp, label: "لینک صفحه", screen: tagEntity.name, },
  { fields: payloadFields(articleEntity).all(), help: followsHelp, label: "لینک صفحه", screen: articleEntity.name, },
  { fields: payloadFields(articleCategoryEntity).all(), help: staysHelp, label: "لینک صفحه", screen: articleCategoryEntity.name, },
  { fields: payloadFields(pageEntity).all(), help: staysHelp, label: "لینک صفحه", screen: pageEntity.name, },
];

for (const { fields, help, label, screen, } of screens) {
  test(`${screen}: the texts of the link`, () => {
    const slug = fields.find((field) => "name" in field && field.name === "slug") as TextField;
    const lock = fields.find((field) => "name" in field && field.name === "slugLock") as { label?: unknown };
    const component = slug.admin?.components?.Field as { clientProps: { labels?: unknown } };

    assert.equal(slug.label, label);
    assert.equal(slug.admin?.description, help);
    assert.equal(slug.required, true);
    assert.equal(slug.unique, true);
    assert.equal(lock.label, "قفل لینک");
    assert.deepEqual(component.clientProps.labels, {
      change: { en: "Change link", fa: "تغییر لینک", },
      generate: { en: "Build from the title", fa: "ساخت خودکار از عنوان", },
    });
  });
}

test("the options of a caller win, key by key", () => {
  const { slug, } = canonicalSlug({
    labels: { change: { en: "Edit", fa: "ویرایش", }, },
    overrides: { slug: { admin: { className: "own", }, label: "نام دیگر", }, },
  });
  const field = payloadFields(defineEntity({ name: "Other", fields: { slug, }, })).field("slug") as TextField;
  const component = field.admin?.components?.Field as { clientProps: { labels: { change: { fa: string }; generate: { fa: string } } } };

  assert.equal(field.label, "نام دیگر");
  assert.equal(field.admin?.description, staysHelp);
  assert.equal(field.admin.className, "own");
  assert.equal(component.clientProps.labels.change.fa, "ویرایش");
  assert.equal(component.clientProps.labels.generate.fa, "ساخت خودکار از عنوان");
});
