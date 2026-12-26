import type { Field, RichTextField, SanitizedConfig } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { initI18n } from "@payloadcms/translations";

import configPromise from "../../payload.config";
import { mapFields } from "./_map-fields.util";
import { createShopEditor } from "./rich-text-editor.util";

const { collections, editor, globals } = await configPromise;

type Feature = {
  sanitizedServerFeatureProps?: {
    enabledHeadingSizes?: string[];
    fields?: { name: string; options?: { value: string }[] }[];
  };
};

const featuresOf = (source: RichTextField["editor"] | SanitizedConfig["editor"]) => (
  source as unknown as { editorConfig: { resolvedFeatureMap: Map<string, Feature> } }
).editorConfig.resolvedFeatureMap;

/** Every formatted text that Payload stores, with the features of its editor. */
const texts = new Map<string, Map<string, Feature>>();

for (const { fields, slug } of [...collections, ...globals]) {
  mapFields(fields as Field[], (field, path) => {
    if (field.type === "richText") texts.set(`${slug}.${path}`, featuresOf(field.editor));

    return field;
  });
}

const short = ["bold", "link", "orderedList", "paragraph", "toolbarFixed", "toolbarInline", "unorderedList"];
const long = [...short, "blockquote", "heading", "upload"].sort();

const keysOf = (features: Map<string, Feature> | undefined) => [...features?.keys() ?? []].sort();

test("every text of the panel has the short or the long set of tools", () => {
  assert.deepEqual(Object.fromEntries([...texts].map(([path, features]) => [path, keysOf(features)])), {
    "articles.content": long,
    "faqs.answer": short,
    "legal-pages.privacy.content": long,
    "legal-pages.returns.content": long,
    "legal-pages.terms.content": long,
    "pages.content": long,
    "products.description": long,
  });
  assert.deepEqual(keysOf(featuresOf(editor)), short);
});

test("a long text has two sizes of headings", () => {
  const sizes = texts.get("articles.content")?.get("heading")?.sanitizedServerFeatureProps?.enabledHeadingSizes;

  assert.deepEqual(sizes, ["h2", "h3"]);
});

test("a link in a text leads to an address, never to another entry of the panel", () => {
  for (const [path, features] of [...texts, ["the root editor", featuresOf(editor)] as const]) {
    const fields = features.get("link")?.sanitizedServerFeatureProps?.fields ?? [];

    assert.deepEqual(fields.map(({ name }) => name), ["text", "linkType", "url", "newTab"], path);
    assert.deepEqual(fields[1]?.options?.map(({ value }) => value), ["custom"], path);
  }
});

test("the editor speaks with the texts of the copy file", async () => {
  const { i18n } = await configPromise;
  const { t } = await initI18n({ config: i18n, context: "client", language: "fa" });
  const say = t as (key: string, vars?: Record<string, unknown>) => string;

  assert.equal(say("lexical:general:placeholder"), "متن را اینجا بنویسید…");
  assert.equal(say("lexical:heading:label", { headingLevel: "2" }), "تیتر 2");
  assert.equal(say("lexical:paragraph:label"), "متن عادی");
  assert.equal(say("lexical:upload:label"), "تصویر");
});

test("an editor brings only the Persian words of the shop, and the whole adapter of the package", async () => {
  const config = await configPromise;
  // The editor writes its words into the config that it gets, so it gets a copy.
  const adapter = await createShopEditor("long")({
    config: { ...config, i18n: { ...config.i18n } },
    parentIsLocalized: false,
  });

  assert.deepEqual(Object.keys(adapter.i18n ?? {}), ["fa"]);
  assert.ok(adapter.CellComponent && adapter.FieldComponent && adapter.validate, "the rest of the adapter is there");
});
