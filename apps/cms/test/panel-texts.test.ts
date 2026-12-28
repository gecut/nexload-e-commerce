import type { Block, CollectionConfig, Field, GlobalConfig } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { type I18n, initI18n } from "@payloadcms/translations";
import { fa } from "@payloadcms/translations/languages/fa";

import configPromise, { commerceCollections, commerceGlobals } from "../src/payload.config";
import { adminSdkCopy } from "../src/shared/lib/_admin-sdk-copy.constants";
import { adminTranslations, editorTranslations } from "../src/shared/lib/_admin-translations.constants";
import {
  brokenOverrides,
  doubledTexts,
  flatTexts,
  missingTexts,
  oldWords,
  type PanelScreen,
  panelScreens,
  panelTexts,
  repeatedHelp,
  textsNotOwned,
  visibleFields,
} from "./panel-texts";

// ---------------------------------------------------------------------------------------------------------------------
// Small screens
// ---------------------------------------------------------------------------------------------------------------------

const words: Record<string, string> = { "general:size": "اندازه", "general:status": "Status" };
const smallI18n = { language: "fa", t: (key: string) => words[key] ?? key } as unknown as I18n;

const collection = (fields: Field[], more: Partial<CollectionConfig> = {}): CollectionConfig => ({
  admin: { description: `راهنمای صفحه ${more.slug ?? "demo"}.` },
  fields,
  labels: { plural: "نمونه‌ها", singular: "نمونه" },
  slug: "demo",
  ...more,
});
const global = (fields: Field[], more: Partial<GlobalConfig> = {}): GlobalConfig => ({
  admin: { description: "راهنمای تنظیمات نمونه." },
  fields,
  label: "تنظیمات نمونه",
  slug: "demo-settings",
  ...more,
});

type Words = { help?: string; label?: string };

const text = (name: string, { help, label = "نام" }: Words = {}): Field => (
  { admin: { description: help }, label, name, type: "text" }
);
const block = (label: string | undefined, fields: Field[]): Block => (
  { fields, labels: label === undefined ? undefined : { plural: label, singular: label }, slug: "hero" }
);

/** Every kind of place, with the words of one text of it. `at` is its name in a finding. */
const places: { at: string; build: (words: Words) => PanelScreen; kind: string }[] = [
  { at: "demo.one", build: (own) => collection([text("one", own)]), kind: "field" },
  { at: "demo-settings.one", build: (own) => global([text("one", own)]), kind: "field of a global" },
  {
    at: "demo.note",
    build: ({ help, label }) => collection([{ admin: { description: help } as object, label, name: "note", type: "ui" }]),
    kind: "ui field",
  },
  {
    at: "demo.tab 1",
    build: ({ help, label }) => collection([{ tabs: [{ description: help, fields: [text("one")], label: label ?? "" }], type: "tabs" }]),
    kind: "tab without a name",
  },
  {
    at: "demo.place",
    build: ({ help, label }) => collection([{ tabs: [{ description: help, fields: [text("one")], label, name: "place" }], type: "tabs" }]),
    kind: "tab with a name",
  },
  {
    at: "demo.section 1",
    build: ({ help, label }) => collection([
      { admin: { description: help }, fields: [text("one")], label: label ?? "", type: "collapsible" },
    ]),
    kind: "collapsible",
  },
  {
    at: "demo.section 1",
    build: ({ help, label }) => collection([{ admin: { description: help }, fields: [text("one")], label, type: "group" }]),
    kind: "group without a name",
  },
  {
    at: "demo.box",
    build: ({ help, label }) => collection([{ admin: { description: help }, fields: [text("one")], label, name: "box", type: "group" }]),
    kind: "group with a name",
  },
  {
    at: "demo.rows",
    build: ({ help, label }) => collection([{
      admin: { description: help },
      fields: [text("one")],
      label,
      labels: { plural: "ردیف‌ها", singular: "ردیف" },
      name: "rows",
      type: "array",
    }]),
    kind: "array",
  },
  {
    at: "demo.rows.one",
    build: (own) => collection([{
      fields: [text("one", own)],
      label: "ردیف‌ها",
      labels: { plural: "ردیف‌ها", singular: "ردیف" },
      name: "rows",
      type: "array",
    }]),
    kind: "field of an array",
  },
  {
    at: "demo.layout.hero.one",
    build: (own) => collection([{
      blocks: [block("بخش", [text("one", own)])],
      label: "چیدمان",
      labels: { plural: "بخش‌ها", singular: "بخش" },
      name: "layout",
      type: "blocks",
    }]),
    kind: "field of a block",
  },
  {
    at: "demo.one",
    build: (own) => collection([{
      tabs: [{
        fields: [{ fields: [{ fields: [text("one", own)], type: "row" }], label: "بخش", type: "collapsible" }],
        label: "زبانه",
      }],
      type: "tabs",
    }]),
    kind: "field below a tab, a section and a row",
  },
];

/** The kinds of place whose text is neither the label nor the help of a place above. */
const otherTexts: { at: string; build: (word: string) => PanelScreen; finding: string }[] = [
  {
    at: "demo name",
    build: (word) => collection([], { labels: { plural: "نمونه‌ها", singular: word } }),
    finding: "demo: no Persian name",
  },
  {
    at: "demo plural name",
    build: (word) => collection([], { labels: { plural: word, singular: "نمونه" } }),
    finding: "demo: no Persian plural name",
  },
  {
    at: "demo-settings name",
    build: (word) => global([], { label: word }),
    finding: "demo-settings: no Persian name",
  },
  {
    at: "demo page help",
    build: (word) => collection([], { admin: { description: word } }),
    finding: "demo: no Persian page help",
  },
  {
    at: "demo.status option paid",
    build: (word) => collection([
      { label: "وضعیت", name: "status", options: [{ label: word, value: "paid" }], type: "select" },
    ]),
    finding: "demo.status: no Persian option paid",
  },
  {
    at: "demo.status option paid",
    build: (word) => collection([
      { label: "وضعیت", name: "status", options: [{ label: word, value: "paid" }], type: "radio" },
    ]),
    finding: "demo.status: no Persian option paid",
  },
  {
    at: "demo.rows row name",
    build: (word) => collection([
      { fields: [], label: "ردیف‌ها", labels: { plural: "ردیف‌ها", singular: word }, name: "rows", type: "array" },
    ]),
    finding: "demo.rows: no Persian row name",
  },
  {
    at: "demo.rows plural row name",
    build: (word) => collection([
      { fields: [], label: "ردیف‌ها", labels: { plural: word, singular: "ردیف" }, name: "rows", type: "array" },
    ]),
    finding: "demo.rows: no Persian plural row name",
  },
  {
    at: "demo.layout row name",
    build: (word) => collection([
      { blocks: [], label: "چیدمان", labels: { plural: "بخش‌ها", singular: word }, name: "layout", type: "blocks" },
    ]),
    finding: "demo.layout: no Persian row name",
  },
  {
    at: "demo.layout.hero label",
    build: (word) => collection([{
      blocks: [block(word, [])],
      label: "چیدمان",
      labels: { plural: "بخش‌ها", singular: "بخش" },
      name: "layout",
      type: "blocks",
    }]),
    finding: "demo.layout.hero: no Persian label",
  },
];

const onePlace = (label: unknown, more: object = {}) => (
  [collection([{ label, name: "one", type: "text", ...more } as Field])]
);

// ---------------------------------------------------------------------------------------------------------------------
// 1. Missing texts
// ---------------------------------------------------------------------------------------------------------------------

test("a text without a Persian letter is found in every kind of place", () => {
  for (const { at, build, kind } of places) {
    assert.deepEqual(missingTexts([build({ label: "نام" })], smallI18n), [], kind);
    assert.deepEqual(missingTexts([build({ label: "Name ۱۲" })], smallI18n), [`${at}: no Persian label`], kind);
  }
  for (const { build, finding } of otherTexts) {
    assert.deepEqual(missingTexts([build("نام")], smallI18n), [], finding);
    assert.deepEqual(missingTexts([build("Name")], smallI18n), [finding]);
  }
});

test("a field without any label is a finding", () => {
  assert.deepEqual(missingTexts(onePlace(undefined), smallI18n), ["demo.one: no Persian label"]);
  assert.deepEqual(missingTexts(onePlace(false), smallI18n), ["demo.one: no Persian label"]);
});

test("an option without a name of its own is a finding", () => {
  const screen = collection([{ label: "وضعیت", name: "status", options: ["paid"], type: "select" }]);

  assert.deepEqual(missingTexts([screen], smallI18n), ["demo.status: no Persian option paid"]);
});

test("a block that stands elsewhere in the config is a finding, because its texts are not read", () => {
  const screen = collection([{
    blockReferences: ["hero" as never],
    blocks: [],
    label: "چیدمان",
    labels: { plural: "بخش‌ها", singular: "بخش" },
    name: "layout",
    type: "blocks",
  }]);

  assert.deepEqual(missingTexts([screen], smallI18n), ["demo.layout.hero: no Persian label"]);
});

test("a label that is a function says what Payload's words make of it", () => {
  type Args = { i18n: I18n; t: I18n["t"] };

  assert.deepEqual(missingTexts(onePlace(({ t }: Args) => t("general:size" as never)), smallI18n), []);
  assert.deepEqual(missingTexts(onePlace(({ i18n }: Args) => i18n.t("general:size" as never)), smallI18n), []);
  assert.deepEqual(
    missingTexts(onePlace(({ t }: Args) => t("general:status" as never)), smallI18n),
    ["demo.one: no Persian label"],
  );
});

test("a ui field needs no label once the list does not offer it as a column", () => {
  const note = (admin: object) => [collection([{ admin, name: "note", type: "ui" } as Field])];

  assert.deepEqual(missingTexts(note({ disableListColumn: true }), smallI18n), []);
  assert.deepEqual(missingTexts(note({}), smallI18n), ["demo.note: no Persian label"]);
});

test("a group may hide its label only where the tab around it says the same", () => {
  const group: Field = { fields: [text("one")], label: false, name: "box", type: "group" };
  const tab = (...fields: Field[]) => [collection([{ tabs: [{ fields, label: "زبانه" }], type: "tabs" }])];

  assert.deepEqual(missingTexts(tab(group), smallI18n), []);
  assert.deepEqual(missingTexts(tab(group, text("two")), smallI18n), ["demo.box: no Persian label"]);
  assert.deepEqual(missingTexts([collection([group])], smallI18n), ["demo.box: no Persian label"]);
  assert.deepEqual(
    missingTexts(tab({ ...group, label: undefined }), smallI18n),
    ["demo.box: no Persian label"],
  );
});

test("a field that nobody can meet needs no text, one that a list still offers does", () => {
  const offTheList = { disableListColumn: true, disableListFilter: true, hidden: true };

  assert.deepEqual(missingTexts(onePlace("Name", { hidden: true }), smallI18n), []);
  assert.deepEqual(missingTexts(onePlace("Name", { admin: { disabled: true } }), smallI18n), []);
  assert.deepEqual(missingTexts(onePlace("Name", { admin: offTheList }), smallI18n), []);
  assert.deepEqual(
    missingTexts(onePlace("Name", { admin: { hidden: true } }), smallI18n),
    ["demo.one: no Persian label"],
  );
});

// ---------------------------------------------------------------------------------------------------------------------
// 2. Old words
// ---------------------------------------------------------------------------------------------------------------------

test("an old word is found in every kind of place, in its label and in its help", () => {
  for (const { at, build, kind } of places) {
    const found = (own: Words) => oldWords(panelTexts([build(own)], smallI18n));

    assert.deepEqual(found({ help: "راهنما", label: "نام" }), [], kind);
    assert.deepEqual(found({ label: "نام تنوع" }), [`${at} label: «تنوع»`], kind);
    assert.deepEqual(found({ help: "نام تنوع را بنویسید.", label: "نام" }), [`${at} help: «تنوع»`], kind);
  }
  for (const { at, build } of otherTexts) {
    assert.deepEqual(oldWords(panelTexts([build("تنوع")], smallI18n)), [`${at}: «تنوع»`]);
  }
});

test("the text of a ui field out of the columns is read too, because its component may print it", () => {
  const note: Field = { admin: { disableListColumn: true }, label: "تنوع", name: "note", type: "ui" };

  assert.deepEqual(oldWords(panelTexts([collection([note])], smallI18n)), ["demo.note label: «تنوع»"]);
});

test("each old word is forbidden also inside a longer word", () => {
  const forbidden = [
    "تنوع", "بازپرداخت", "شماره همراه", "در حال پردازش", "تسویه", "دیدگاه", "پیام یا درخواست همکاری", "رسانه", "تعدیل",
    "نامک", "Slug", "نشانی صفحه", "کارمند", "مرجوعی", "رمز عبور", "تیراژ", "جایگاه چاپ", "محل چاپ", "پیوند", "URL", "API",
    "صدم درصد", "واحد پایه", "سرویس‌دهنده", "ارائه‌دهنده", "جدید", "تکرارناپذیری", "داشبورد", "فیلد", "آپلود",
    "لغو انتشار", "لطفا", "با موفقیت",
  ];

  for (const word of forbidden) {
    assert.deepEqual(oldWords({ "general:save": `این ${word}‌ها را ببینید` }), [`general:save: «${word}»`]);
  }
});

test("three old words are forbidden as a whole word only", () => {
  const right = ["باقی‌مانده", "مسئول", "نویسنده", "ساماندهی", "پسندیده"];

  assert.deepEqual(oldWords(Object.fromEntries(right.map((word) => [word, `این ${word} است`]))), []);
  for (const word of ["مانده", "سئو", "سند"]) {
    for (const sentence of [word, `این ${word} است`, `«${word}»`, `${word}، دیگر`, `(${word})`]) {
      assert.deepEqual(oldWords({ key: sentence }), [`key: «${word}»`], sentence);
    }
  }
});

test("a mark after a whole word does not hide it", () => {
  // The marks as code points, because they are easy to lose in an editor: hamza above, and kasra.
  assert.deepEqual(oldWords({ key: "مانده\u0654 حساب" }), ["key: «مانده»"]);
  assert.deepEqual(oldWords({ key: "سند\u0650 خرید" }), ["key: «سند»"]);
  // A joiner or a letter after the mark still makes a longer word.
  assert.deepEqual(oldWords({ joined: "مانده\u200cی حساب", longer: "سند\u0650ی" }), []);
});

test("an old word is found also with Arabic letters and in another case", () => {
  assert.deepEqual(oldWords({ key: "پ\u064aوند" }), ["key: «پیوند»"]);
  assert.deepEqual(oldWords({ key: "\u0643ارمند" }), ["key: «کارمند»"]);
  assert.deepEqual(oldWords({ key: "یک slug و url و Api" }), ["key: «Slug»", "key: «URL»", "key: «API»"]);
});

test("a snapshot is not a picture", () => {
  const snapshot = (label: string, name = "productSnapshot", help?: string) => (
    oldWords(panelTexts([collection([text(name, { help, label })])], smallI18n))
  );

  assert.deepEqual(snapshot("تصویر محصول"), ["demo.productSnapshot label: «تصویر»"]);
  assert.deepEqual(snapshot("محصول و تصویر"), []);
  assert.deepEqual(snapshot("تصویر محصول", "image"), []);
  assert.deepEqual(snapshot("محصول", "productSnapshot", "تصویر محصول"), []);
});

// ---------------------------------------------------------------------------------------------------------------------
// 3. Repeated help
// ---------------------------------------------------------------------------------------------------------------------

const help = "یک راهنما برای دو جا.";

test("a help sentence on two screens is found from every kind of place", () => {
  const other = collection([text("one", { help })], { slug: "other" });

  for (const { at, build, kind } of places) {
    const screens = [build({ help, label: "نام" }), other];

    assert.deepEqual(repeatedHelp([build({ help: "راهنمای دیگر.", label: "نام" }), other], []), [], kind);
    assert.deepEqual(repeatedHelp(screens, []), [`«${help}»: ${at}, other.one`], kind);
    assert.deepEqual(repeatedHelp(screens, [[at, "other.one", "third.one"]]), [], kind);
  }
});

test("the help of a page counts too", () => {
  const screens = [
    collection([], { admin: { description: help } }),
    global([text("one", { help })]),
  ];

  assert.deepEqual(repeatedHelp(screens, []), [`«${help}»: demo, demo-settings.one`]);
  assert.deepEqual(repeatedHelp(screens, [["demo", "demo-settings.one"]]), []);
});

test("one place outside the group makes a finding of all of them", () => {
  const screens = ["a", "b", "c"].map((slug) => collection([text("one", { help })], { slug }));

  assert.deepEqual(repeatedHelp(screens, [["a.one", "b.one"], ["b.one", "c.one"]]), [`«${help}»: a.one, b.one, c.one`]);
});

test("the same help twice on one screen is no finding", () => {
  assert.deepEqual(repeatedHelp([collection([text("one", { help }), text("two", { help })])], []), []);
});

test("a help that is no plain text cannot be compared, so it is a finding", () => {
  const screen = collection([{ admin: { description: () => help }, name: "one", type: "text" }]);

  assert.deepEqual(repeatedHelp([screen], []), ["demo.one: help is not a plain text"]);
});

// ---------------------------------------------------------------------------------------------------------------------
// 4. A text in two places
// ---------------------------------------------------------------------------------------------------------------------

test("a text that a later layer writes over is found in every kind of place", () => {
  for (const { at, build, kind } of places) {
    const raw = [build({ help, label: "نام" })];

    assert.deepEqual(doubledTexts(raw, [build({ help, label: "نام" })], []), [], kind);
    // A section has no name to find it by, so one with another text is another section.
    const [label, sentence] = / \d+$/u.test(at)
      ? [`${at}: not in the panel`, `${at}: not in the panel`]
      : [`${at}: another label in the panel`, `${at}: another help in the panel`];

    assert.deepEqual(doubledTexts(raw, [build({ help, label: "نام دیگر" })], []), [label], kind);
    assert.deepEqual(doubledTexts(raw, [build({ help: "دیگر", label: "نام" })], []), [sentence], kind);
  }
  for (const { at, build } of otherTexts) {
    const part = at.replace(/^\S+ /u, "");

    assert.deepEqual(doubledTexts([build("نام")], [build("نام دیگر")], []), [
      `${at.replace(/ .*$/u, "")}: another ${part} in the panel`,
    ]);
  }
});

test("a text that only the panel has is no finding here", () => {
  assert.deepEqual(doubledTexts(onePlace(undefined), onePlace("نام"), []), []);
});

test("a label may go away only where rule 1 allows it", () => {
  const group = (label: false | string): Field => ({ fields: [text("one")], label, name: "box", type: "group" });
  const tab = (field: Field) => [collection([{ tabs: [{ fields: [field], label: "زبانه" }], type: "tabs" }])];
  const raw = [collection([group("گروه")])];

  assert.deepEqual(doubledTexts(raw, tab(group(false)), []), []);
  assert.deepEqual(doubledTexts(raw, [collection([group(false)])], []), ["demo.box: another label in the panel"]);
});

test("a field may be hidden in the panel, but not lost", () => {
  const raw = [collection([text("one"), text("two")])];
  const hidden = { ...text("two"), hidden: true } as Field;

  assert.deepEqual(doubledTexts(raw, [collection([text("one"), hidden])], []), []);
  assert.deepEqual(doubledTexts(raw, [collection([text("one")])], []), ["demo.two: not in the panel"]);
});

test("a shop screen that the panel does not have is a finding", () => {
  assert.deepEqual(doubledTexts([collection([])], [], []), ["demo: not in the panel"]);
  assert.deepEqual(textsNotOwned([collection([])], []), ["demo: not in the panel"]);
});

test("the copy of the SDK texts holds no screen of the shop", () => {
  const screens = [collection([])];

  assert.deepEqual(doubledTexts(screens, screens, ["payment-tasks"]), []);
  assert.deepEqual(doubledTexts(screens, screens, ["demo"]), ["demo: also in the texts of the SDK"]);
});

test("a shop screen that leaves a text to Payload is found in every kind of place", () => {
  for (const { at, build, kind } of places) {
    const built = [build({ label: "نام" })];

    assert.deepEqual(textsNotOwned(built, built), [], kind);
    assert.deepEqual(textsNotOwned([build({ label: "Name" })], built), [`${at}: no Persian label`], kind);
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// 5. Overrides
// ---------------------------------------------------------------------------------------------------------------------

test("an override that Payload cannot use is found", () => {
  const known = { "general:save": "Save {{label}} of {{count}}", "general:sure": "Will <1>stop</1>. Sure?" };
  const found = (overrides: Record<string, string>) => brokenOverrides(overrides, known);

  assert.deepEqual(found({ "general:save": "ذخیره {{label}}", "general:sure": "<1>می‌ایستد</1>. ادامه؟" }), []);
  assert.deepEqual(found({ "general:safe": "ذخیره" }), ["general:safe: unknown to Payload"]);
  assert.deepEqual(found({ "general:save": "" }), ["general:save: empty"]);
  assert.deepEqual(found({ "general:save": "  " }), ["general:save: empty"]);
  assert.deepEqual(found({ "general:save": known["general:save"] }), ["general:save: the same as Payload's"]);
  assert.deepEqual(found({ "general:save": "ذخیره {{name}}" }), ["general:save: unknown {{name}}"]);
  assert.deepEqual(found({ "general:sure": "می‌ایستد. ادامه؟" }), ["general:sure: other tags"]);
  assert.deepEqual(found({ "general:sure": "<1>می‌ایستد. ادامه؟" }), ["general:sure: other tags"]);
});

// ---------------------------------------------------------------------------------------------------------------------
// The panel itself
// ---------------------------------------------------------------------------------------------------------------------

const config = await configPromise;
const i18n = await initI18n({ config: config.i18n, context: "client", language: "fa" });
const raw: PanelScreen[] = [...commerceCollections, ...commerceGlobals];
const screens = panelScreens([...config.collections, ...config.globals]);
// The editor puts its words into the config, but Payload's type of the translations does not know them.
const { en: editorKnown, fa: panelWords } = config.i18n.translations as unknown as (
  Record<"en" | "fa", { lexical: Record<string, unknown> }>
);

const at = (field: string, ...slugs: string[]) => slugs.map((slug) => `${slug}.${field}`);

/** The help that several screens share, as the owner approved it. A longer list needs the owner's yes. */
const repeatedHelpAllowed = [
  at("slug", "products", "categories", "brands", "tags", "hat-models", "article-categories", "pages"),
  at("active", "categories", "hat-models", "fabrics", "hat-sizes", "decoration-methods", "article-categories"),
  at(
    "sortOrder", "categories", "product-media", "product-categories", "hat-models", "fabrics", "hat-sizes",
    "decoration-methods", "faqs", "navigation.items", "shipping-methods", "payment-methods",
  ),
  ...["seoTitle", "seoDescription"].map((field) => (
    at(field, "articles", "pages", "legal-pages.terms", "legal-pages.privacy", "legal-pages.returns")
  )),
  [
    "product-variants.pricingTiers.discountBasisPoints",
    "discounts.basisPoints",
    "custom-order-settings.quantityTiers.discountBasisPoints",
  ],
  ["order-events", "custom-order-events"],
  ["orders.paymentDeadline", "store-settings.paymentTimeoutMinutes"],
  ["reviews.title", "reviews.body", "inquiries.message"],
  ["addresses.recipientPhone", "sms-settings.adminPhones.phone"],
  at("title", "shipping-methods", "payment-methods"),
  ["shipping-methods.active", "payment-methods.isEnabled"],
];

test("the walk sees the whole panel", () => {
  assert.equal(screens.length, 62);
  assert.ok(screens.flatMap(visibleFields).length > 600);
});

test("the walk reaches every type of field that the panel shows, and its tabs and sections", () => {
  const types = new Set(screens.flatMap(visibleFields).map(({ field }) => field.type));
  const keys = Object.keys(panelTexts(screens, i18n));

  assert.deepEqual([...types].sort(), [
    "array", "checkbox", "date", "email", "group", "join", "json", "number", "relationship", "richText", "select",
    "text", "textarea", "ui", "upload",
  ]);
  assert.ok(keys.some((key) => / \d+ label$/u.test(key) && key.includes(".tab ")));
  assert.ok(keys.some((key) => / \d+ label$/u.test(key) && key.includes(".section ")));
});

test("every place of the allowed list exists", () => {
  const known = new Set(screens.flatMap((screen) => (
    [screen.slug, ...visibleFields(screen).map(({ path }) => `${screen.slug}.${path}`)]
  )));

  assert.deepEqual(repeatedHelpAllowed.flat().filter((place) => !known.has(place)), []);
});

test("every shop screen owns its texts", () => {
  assert.deepEqual(textsNotOwned(raw, screens), []);
});

test("every text of the panel is Persian", () => {
  assert.deepEqual(missingTexts(screens, i18n), []);
});

test("the panel holds no old or technical word", () => {
  assert.deepEqual(oldWords({
    ...panelTexts(screens, i18n),
    ...flatTexts(adminTranslations.fa),
    ...flatTexts({ lexical: editorTranslations }),
  }), []);
});

test("no help stands on two screens without a reason", () => {
  assert.deepEqual(repeatedHelp(screens, repeatedHelpAllowed), []);
});

test("no later layer writes over a text of the shop", () => {
  assert.deepEqual(doubledTexts(raw, screens, Object.keys(adminSdkCopy)), []);
});

test("Payload can use every word that the shop gives it", () => {
  assert.deepEqual(brokenOverrides(flatTexts(adminTranslations.fa), flatTexts(fa.translations)), []);
  assert.deepEqual(brokenOverrides(flatTexts({ lexical: editorTranslations }), flatTexts(editorKnown)), []);
});

test("the editor skips no word", () => {
  const editorTexts = flatTexts({ lexical: panelWords.lexical });

  assert.ok(Object.keys(editorTexts).length > 0);
  assert.deepEqual(Object.keys(editorTexts).filter((key) => editorTexts[key] === "[SKIPPED]"), []);
});
