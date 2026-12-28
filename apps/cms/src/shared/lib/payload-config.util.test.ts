import type { Config, DocumentTabCondition, Field, FieldHook, FlattenedField, PayloadRequest, TextField } from "payload";

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { initI18n } from "@payloadcms/translations";
import { fa } from "@payloadcms/translations/languages/fa";
import { ValidationError } from "payload";
import { z } from "zod";

import { fixtureStaffUser } from "../../../test/commerce-fixtures";
import { sdkCollections } from "../../../test/sdk-collections";
import configPromise from "../../payload.config";
import { attachFieldComponents } from "./_admin-field-components.util";
import { adminTranslations } from "./_admin-translations.constants";
import { isHidden, isReadOnly } from "./_form-fields.util";
import { mapFields } from "./_map-fields.util";
import { adminPresentationPlugin } from "./admin-presentation-plugin.config";

test("payload config installs nexload preset plugins with Tehran timezone and fa fallback", async () => {
  const config = await configPromise;

  assert.ok(Array.isArray(config.plugins));
  assert.equal(config.plugins.length, 8);
  assert.equal(config.admin.timezones.defaultTimezone, "Asia/Tehran");
  assert.equal(config.i18n.fallbackLanguage, "fa");
});

// The rows of the copy file, chapter 1, that Payload's own texts give way to.
const panelTexts = {
  authentication: {
    account: "حساب من",
    changePassword: "تغییر رمز",
    confirmPassword: "تکرار رمز",
    emailOrUsername: "شماره موبایل",
    failedToUnlock: "ورود این حساب باز نشد. دوباره تلاش کنید.",
    forceUnlock: "باز کردن ورود این همکار",
    forgotPassword: "فراموشی رمز",
    forgotPasswordUsernameInstructions: "رمز را فراموش کرده‌اید؟ به مدیر فروشگاه بگویید.",
    logBackIn: "ورود دوباره",
    loggedOutInactivity: "چون مدتی کاری نکردید، از پنل خارج شدید.",
    loggedOutSuccessfully: "از پنل خارج شدید.",
    loggingOut: "در حال خروج…",
    newPassword: "رمز تازه",
    stayLoggedIn: "بله، هنوز اینجا هستم",
    successfullyUnlocked: "ورود این حساب باز شد.",
    username: "شماره موبایل",
    usernameNotValid: "شماره موبایل معتبر نیست.",
    youAreInactive: "مدتی است کاری نکرده‌اید و به‌زودی از پنل خارج می‌شوید. هنوز اینجا هستید؟",
  },
  error: {
    logoutFailed: "خروج انجام نشد. دوباره تلاش کنید.",
    notAllowedToAccessPage: "دوباره وارد شوید یا به مدیر بگویید.",
    unauthorized: "از پنل خارج شده‌اید یا اجازه دیدن این بخش را ندارید.",
    unauthorizedAdmin: "این حساب اجازه ورود به پنل را ندارد.",
    userLocked: "ورود این حساب تا ۱۵ دقیقه بسته است. بعد دوباره تلاش کنید یا به مدیر بگویید.",
    usernameAlreadyRegistered: "این شماره موبایل قبلاً برای یک همکار ثبت شده است.",
    usernameOrPasswordIncorrect: "شماره موبایل یا رمز اشتباه است.",
  },
  fields: {
    passwordsDoNotMatch: "دو رمز یکی نیستند. دوباره بنویسید.",
  },
  general: {
    backToDashboard: "بازگشت به شروع کار",
    newPassword: "رمز تازه",
    notFound: "پیدا نشد",
    nothingFound: "این صفحه پیدا نشد",
    password: "رمز",
    payloadSettings: "تنظیمات پنل",
    resetPreferences: "برگشت چیدمان پنل به حالت اول",
    resetPreferencesDescription: "ستون‌ها و ترتیبی که برای فهرست‌ها انتخاب کرده‌اید، به حالت اول برمی‌گردد.",
    resettingPreferences: "کمی صبر کنید…",
    sorryNotFound: "شاید لینک آن عوض شده باشد یا اجازه دیدنش را نداشته باشید.",
  },
  validation: {
    username: "یک شماره موبایل معتبر وارد کنید.",
  },
} as const;

test("the login, the logout and the account speak with the texts of the copy file", async () => {
  const config = await configPromise;
  const { t } = await initI18n({ config: config.i18n, context: "client", language: "fa" });
  const payloadTexts = fa.translations as unknown as Record<keyof typeof panelTexts, object>;

  for (const group of Object.keys(panelTexts) as (keyof typeof panelTexts)[]) {
    for (const [key, text] of Object.entries(panelTexts[group])) {
      const name = `${group}:${key}`;

      assert.ok(key in payloadTexts[group], `Payload knows ${name}`);
      assert.equal(t(name as Parameters<typeof t>[0]), text, name);
    }
  }
});

test("the panel and its editor speak plain Persian, and English keeps its words", async () => {
  const { collections, i18n } = await configPromise;
  const { t } = await initI18n({ config: i18n, context: "client", language: "fa" });
  const say = t as (key: string, vars?: Record<string, unknown>) => string;
  const translations = i18n.translations as Record<string, { lexical: Record<string, Record<string, string>> }>;
  const { heading, link } = translations.fa?.lexical ?? {};

  assert.equal(link?.label, "لینک");
  assert.equal(heading?.label, "تیتر {{headingLevel}}");
  assert.ok(translations.en?.lexical.link?.label);

  assert.equal(say("error:followingFieldsInvalid", { count: 1 }), "این بخش را درست کنید:");
  assert.equal(say("error:followingFieldsInvalid", { count: 7 }), "این بخش‌ها را درست کنید:");
  assert.equal(say("authentication:apiKey"), "کلید اتصال");
  assert.equal(say("general:dashboard"), "شروع کار");
  assert.equal(say("general:searchBy", { label: "نام" }), "جست‌وجو: نام");
  // The browser title of a page for a new entry: «افزودن - مدل کلاه - …».
  assert.equal(say("general:creating"), "افزودن");
  assert.equal(say("general:confirmDeletion"), "حذف");
  // Payload writes `...` after this one itself.
  assert.equal(say("general:loading"), "کمی صبر کنید");

  const fields = collections.find(({ slug }) => slug === "service-accounts")?.fields ?? [];
  const mark = fields.filter((field) => "name" in field && field.name === "hasAPIKey");

  assert.equal(mark.length, 1);
  assert.ok(mark[0] && "label" in mark[0] && "virtual" in mark[0]);
  assert.equal(mark[0].label, "کلید اتصال ثبت شده است");
  assert.equal(mark[0].virtual, true);
  assert.equal(mark[0].admin?.disableBulkEdit, true, "nobody can set it, so several rows at once cannot either");
});

const partsOf = (text = "") => new Set(text.match(/\{\{.*?\}\}|<\/?\d+>/gu));

test("every text of the bundle answers a text of Payload and asks for no value that Payload does not give", () => {
  const known = fa.translations as unknown as Record<string, Record<string, string>>;

  for (const [group, texts] of Object.entries(adminTranslations.fa)) {
    for (const [key, text] of Object.entries(texts)) {
      const theirs = known[group]?.[key];

      assert.ok(theirs, `Payload knows ${group}:${key}`);
      assert.deepEqual([...partsOf(text)].filter((part) => !partsOf(theirs).has(part)), [], `${group}:${key}`);
    }
  }
});

test("no text of the bundle is empty, because Payload would print its key", async () => {
  const config = await configPromise;
  const { authentication, lexical, ...groups } = config.i18n.translations.fa as Record<string, Record<string, string>>;

  assert.ok(authentication && !("forgotPasswordQuestion" in authentication));
  assert.ok(Object.values({ authentication, ...groups }).every((texts) => Object.values(texts).every(Boolean)));
  assert.ok(lexical && Object.keys(lexical).length > 1, "the texts of the editor are still there");
});

test("the plugin keeps the texts of other sources", async () => {
  const { i18n } = adminPresentationPlugin({
    collections: await sdkCollections(),
    i18n: {
      translations: {
        en: { validation: { required: "Fill this in" } },
        fa: { lexical: { link: "پیوند" }, validation: { timezoneRequired: "پر کنید", username: "نام" } },
      },
    },
  } as unknown as Config) as { i18n: { translations: Record<"en" | "fa", Record<string, object>> } };

  assert.deepEqual(i18n.translations.en, { validation: { required: "Fill this in" } });
  assert.deepEqual(i18n.translations.fa.lexical, { link: "پیوند" });
  assert.deepEqual(i18n.translations.fa.validation, {
    ...adminTranslations.fa.validation,
    timezoneRequired: "پر کنید",
    username: "یک شماره موبایل معتبر وارد کنید.",
  });
});

test("the panel asks no other site for a picture of the person", async () => {
  const config = await configPromise;

  assert.equal(config.admin.avatar, "default");
});

test("payload config schedules the SDK payment event redispatch every minute on the commerce-payments queue", async () => {
  const config = await configPromise;
  const redispatch = config.jobs.tasks?.find((task) => task.slug === "payment-redispatch-events");
  const autoRun = Array.isArray(config.jobs.autoRun) ? config.jobs.autoRun : [];

  assert.deepEqual(redispatch?.schedule, [{ cron: "* * * * *", queue: "commerce-payments", }]);
  assert.ok(autoRun.some((entry) => entry.queue === "commerce-payments"));
});

test("payload config hides the SDK provider refund action on invoices", async () => {
  const config = await configPromise;
  const invoices = config.collections.find((collection) => collection.slug === "payment-invoices");
  const refundAction = invoices?.fields.find((field) => "name" in field && field.name === "refundAction");
  const condition = refundAction?.admin?.condition as ((...args: unknown[]) => boolean) | undefined;

  assert.ok(condition);
  assert.equal(condition({ status: "paid", }, {}, { user: { collection: "staff", id: 1, role: "admin", status: "active", }, }), false);
});

test("payload config mounts the SDK payment and SMS operations side by side under /operations", async () => {
  const config = await configPromise;
  const paths = config.endpoints.filter((endpoint) => endpoint.method === "post").map((endpoint) => endpoint.path);

  assert.ok(paths.includes("/operations/payment/listMethods"));
  assert.ok(paths.includes("/operations/sms/claimMessages"));
  assert.equal(new Set(paths).size, paths.length);
});

// The table of design section 2.2, written out here so that the test can disagree with the code.
const menuGroups = {
  "محصولات و تخفیف": ["product-variants", "categories", "brands", "tags", "media", "discounts"],
  "گزینه‌های سفارش اختصاصی": ["hat-models", "fabrics", "hat-sizes", "decoration-methods", "custom-order-settings"],
  "محتوای سایت": ["articles", "article-categories", "pages", "faqs", "home-page", "navigation", "contact-channels", "legal-pages"],
  "پرداخت و بازگشت وجه": [
    "order-refunds",
    "payment-invoices",
    "payment-attempts",
    "payment-refunds",
    "payment-settlements",
    "custom-order-adjustments",
  ],
  "تنظیمات فروشگاه": [
    "shipping-methods",
    "payment-methods",
    "sms-providers",
    "store-settings",
    "commerce-policy",
    "sms-settings",
  ],
  "کاربران و دسترسی": ["staff", "service-accounts"],
  "گزارش‌های فنی": ["notifications", "sms-messages", "payment-verifications", "payment-tasks", "payment-events"],
};

test("payload config groups the admin nav by task", async () => {
  const config = await configPromise;
  const entities = [...config.collections, ...config.globals];
  const groupOf = (slug: string) => entities.find((entity) => entity.slug === slug)?.admin.group;

  for (const slug of ["orders", "custom-orders", "order-returns", "reviews", "inquiries", "products", "customers"]) {
    assert.equal(groupOf(slug), false, `${slug} stands in the daily block`);
  }

  const listed = Object.entries(menuGroups).flatMap(([group, slugs]) => slugs.map((slug) => ({ group, slug })));

  for (const { group, slug } of listed) {
    assert.equal(groupOf(slug), group, `group of ${slug}`);
  }

  const visibleElsewhere = entities.filter(({ admin, slug }) => (
    admin.hidden !== true && admin.group && !listed.some((entry) => entry.slug === slug)
  ));

  assert.deepEqual(visibleElsewhere.map(({ slug }) => slug), []);
  assert.equal(groupOf("custom-order-files"), undefined);
});

test("the menu shows the seven groups in their order", async () => {
  const config = await configPromise;
  // Payload adds hidden collections of its own, with a group that nobody sees.
  const groups = config.collections
    .filter(({ admin }) => admin.hidden !== true && admin.group)
    .map(({ admin }) => admin.group);

  assert.deepEqual([...new Set(groups)], Object.keys(menuGroups));
});

test("support does not see the ten pages of B3", async () => {
  const config = await configPromise;
  const adminPages = [
    "hat-models",
    "fabrics",
    "hat-sizes",
    "decoration-methods",
    "notifications",
    "store-settings",
    "commerce-policy",
    "custom-order-settings",
    "legal-pages",
    "staff",
  ];

  for (const slug of adminPages) {
    const hidden = [...config.collections, ...config.globals].find((entity) => entity.slug === slug)?.admin.hidden;

    assert.ok(typeof hidden === "function", `${slug} decides by the person`);

    const hiddenFor = hidden as (args: { user: unknown }) => boolean;

    assert.equal(hiddenFor({ user: fixtureStaffUser("employee") }), true, `${slug} is hidden for an employee`);
    assert.equal(hiddenFor({ user: fixtureStaffUser("admin") }), false, `${slug} is shown to an admin`);
  }
});

test("the limit of the low stock card can be changed, and its help says what it does", async () => {
  const config = await configPromise;
  const policy = config.globals.find(({ slug }) => slug === "commerce-policy");
  const found = new Map<string, Field>();

  mapFields(policy?.fields ?? [], (field, path) => {
    found.set(path, field);

    return field;
  });

  const hidden = policy?.admin.hidden;
  const group = found.get("inventory");
  const limit = found.get("inventory.lowStockThreshold");

  assert.ok(typeof hidden === "function");
  assert.equal(hidden({ user: fixtureStaffUser("admin") } as unknown as Parameters<typeof hidden>[0]), false);
  assert.ok(group?.type === "group");
  assert.ok(limit?.type === "number");
  for (const field of [group, limit]) {
    assert.notEqual(field.hidden, true);
    assert.notEqual(field.admin?.hidden, true);
  }
  assert.equal(limit.label, "از چه تعدادی «رو به پایان» است؟");
  assert.equal(
    limit.admin?.description,
    "مدلی که موجودی آن به این عدد یا کمتر برسد، در «شروع کار» دیده می‌شود. اگر پیامک آن در «تنظیمات پیامک» روشن باشد، برای مدیر هم پیامک می‌رود. این عدد چیزی را در سایت عوض نمی‌کند.",
  );
});

test("the daily pages have the names of the menu", async () => {
  const config = await configPromise;
  const namesOf = (slug: string) => config.collections.find((collection) => collection.slug === slug)?.labels;

  assert.deepEqual(namesOf("custom-orders"), { plural: "سفارش اختصاصی", singular: "سفارش اختصاصی" });
  assert.deepEqual(namesOf("reviews"), { plural: "نظرها", singular: "نظر" });
  assert.deepEqual(namesOf("inquiries"), { plural: "پیام‌ها", singular: "پیام" });
});

test("nobody can type into the account of a stored refund", async () => {
  const config = await configPromise;
  const fields = config.collections.find(({ slug }) => slug === "order-refunds")?.flattenedFields ?? [];
  const destination = fields.find(({ name }) => name === "destination");

  assert.ok(destination && "flattenedFields" in destination);
  for (const [name, kind] of [["sheba", "sheba"], ["cardNumber", "card"]]) {
    const field: FlattenedField | undefined = destination.flattenedFields.find((one) => one.name === name);
    const admin: TextField["admin"] = (field as TextField | undefined)?.admin;

    // The component of the package reads the lock of the field.
    assert.deepEqual(admin?.components?.Field, {
      clientProps: { kind },
      path: "@nexload-sdk/payload-fields/admin/validated-text-field#ValidatedTextFieldComponent",
    }, name);
    assert.equal(admin.readOnly, true, name);
  }
});

test("payload config names the parts of a custom order as its customer reads them", async () => {
  const config = await configPromise;
  const labelOf = (slug: string, name: string) => {
    const field = config.collections.find((collection) => collection.slug === slug)?.flattenedFields.find((one) => one.name === name);

    return field && "label" in field ? field.label : undefined;
  };

  // «مبلغ کل» of the panel is another amount: with the shipping and the changes.
  assert.equal(labelOf("custom-orders", "orderTotal"), "جمع سفارش");
  assert.equal(labelOf("custom-order-adjustments", "reason"), "دلیل تغییر مبلغ (مشتری این متن را می‌بیند)");
});

test("payload config gives the SDK collections Persian names and field labels", async () => {
  const config = await configPromise;
  const methods = config.collections.find((collection) => collection.slug === "payment-methods");
  const label = (name: string) => {
    const field = methods?.fields.find((candidate) => "name" in candidate && candidate.name === name);

    return field && "label" in field ? field.label : undefined;
  };

  assert.deepEqual(methods?.labels, { plural: "روش‌های پرداخت", singular: "روش پرداخت" });
  assert.equal(label("type"), "نوع درگاه");
  assert.equal(label("isEnabled"), "فعال");

  const cards = methods.fields.find((candidate) => "name" in candidate && candidate.name === "cards");

  assert.deepEqual(cards && "labels" in cards ? cards.labels : undefined, { plural: "کارت‌ها", singular: "کارت" });
});

test("payload config keeps the order of the collections that share an index name", async () => {
  // Postgres gives the second one a suffix, so another order would rename an index.
  const config = await configPromise;
  const position = (slug: string) => config.collections.findIndex((collection) => collection.slug === slug);

  assert.ok(position("wishlist-items") < position("reviews"));
  assert.ok(position("orders") < position("custom-orders"));
});

// Payload adds these after the plugins ran, so the presentation plugin never sees them. Nobody is shown them.
const isAddedByPayload = (kind: "collection" | "global", slug: string, path: string) => (
  slug.startsWith("payload-")
  || (kind === "global" && ["createdAt", "updatedAt"].includes(path))
  || (slug === "staff" && (
    ["lockUntil", "resetPasswordExpiration", "resetPasswordRequestedAt"].includes(path) || path.startsWith("sessions.")
  ))
);

test("every date of the shop has the Jalali cell", async () => {
  const config = await configPromise;
  const entities = [
    ...config.collections.map(({ fields, slug }) => ({ fields, kind: "collection" as const, slug })),
    ...config.globals.map(({ fields, slug }) => ({ fields, kind: "global" as const, slug })),
  ];
  const checked: string[] = [];
  const withoutCell: string[] = [];

  for (const { fields, kind, slug } of entities) {
    mapFields(fields, (field, path) => {
      if (field.type === "date" && !isAddedByPayload(kind, slug, path)) {
        const cell = field.admin?.components?.Cell as { path?: string } | undefined;
        const isJalali = cell?.path === "@/admin/lists/date-cell.comp.client#DateCell";

        checked.push(`${slug}.${path}`);
        if (!isJalali) {
          withoutCell.push(`${slug}.${path}`);
        }
      }

      return field;
    });
  }

  assert.deepEqual(withoutCell, []);
  for (const path of ["customers.createdAt", "discounts.startsAt", "sms-messages.createdAt", "sms-settings.credit.readAt"]) {
    assert.ok(checked.includes(path), `${path} is checked`);
  }
});

test("the panel is light only", async () => {
  const config = await configPromise;

  assert.equal(config.admin.theme, "light");
});

test("the edit of several rows offers no field that the page hides or locks", async () => {
  const { collections } = await (await import("@/payload.config")).default;
  // The picker of Payload itself. The package has no export for it, only for its neighbour.
  const picker = new URL("reduceFieldOptions.js", import.meta.resolve("@payloadcms/ui/elements/FieldSelect"));
  const { reduceFieldOptions } = await import(picker.href) as {
    reduceFieldOptions: (input: { fields: Field[]; permissions: true }) => { value: { field: Field; path: string } }[];
  };
  const offers = (slug: string) => reduceFieldOptions({
    fields: collections.find((collection) => collection.slug === slug)?.fields ?? [],
    permissions: true,
  });
  const ofPicture = /^(?:focal[XY]|sizes\..*)$/u;
  // The collections of Payload itself have no page here.
  const own = collections.filter(({ slug }) => !slug.startsWith("payload-"));
  const wrong = own.flatMap(({ slug }) => offers(slug).flatMap(({ value: { field, path } }) => {
    // Payload adds the sizes of a picture after every plugin, and they take no such setting.
    return (isHidden(field) || isReadOnly(field)) && !ofPicture.test(path) ? [`${slug}.${path}`] : [];
  }));

  assert.deepEqual(wrong, []);
  assert.deepEqual(offers("media").map(({ value }) => value.path).filter((path) => !ofPicture.test(path)), ["alt"]);
  // What staff may change stays.
  for (const [slug, path] of [["customers", "firstName"], ["products", "title"], ["discounts", "endsAt"]] as const) {
    assert.ok(offers(slug).some(({ value }) => value.path === path), `${slug}.${path}`);
  }
});

test("no screen has an API tab", async () => {
  const config = await configPromise;
  const withApiTab = [...config.collections, ...config.globals]
    .filter(({ admin, slug }) => !slug.startsWith("payload-") && admin.hideAPIURL !== true)
    .map(({ slug }) => slug);

  assert.deepEqual(withApiTab, []);
});

test("the edit tab shows only beside the versions tab", async () => {
  const config = await configPromise;
  const showsEditTab = (slug: string, permissions: object) => {
    const collectionConfig = config.collections.find((collection) => collection.slug === slug);
    const globalConfig = config.globals.find((global) => global.slug === slug);
    const condition = (collectionConfig ?? globalConfig)?.admin.components?.views?.edit?.default?.tab?.condition;

    assert.ok(condition, `${slug} has a condition for its edit tab`);

    return condition({ collectionConfig, config, globalConfig, permissions } as Parameters<DocumentTabCondition>[0]);
  };

  assert.equal(showsEditTab("orders", { collections: { orders: { readVersions: true } } }), false);
  assert.equal(showsEditTab("articles", { collections: { articles: { readVersions: true } } }), true);
  assert.equal(showsEditTab("articles", { collections: { articles: {} } }), false);
  assert.equal(showsEditTab("store-settings", { globals: { "store-settings": { readVersions: true } } }), false);
});

const orderPages = [
  { panel: "orderActions", slug: "orders" },
  { panel: "customOrderActions", slug: "custom-orders" },
];

for (const { panel, slug } of orderPages) {
  test(`the page of ${slug} is the panel, the three tabs and what only some need`, async () => {
    const config = await configPromise;
    const fields = config.collections.find((collection) => collection.slug === slug)?.fields ?? [];
    const [first, cancellation, tabs, technical] = fields;
    const tabFields = fields.filter((field) => field.type === "tabs");

    assert.ok(first && "name" in first);
    assert.equal(first.name, panel);
    assert.ok(cancellation?.type === "group");
    assert.equal(cancellation.label, "لغو سفارش");
    assert.equal(tabFields.length, 1);
    assert.equal(tabFields[0], tabs);
    assert.deepEqual(tabFields[0]?.tabs.map(({ label }) => label), ["کالاها و مبلغ", "گیرنده و ارسال", "پرداخت"]);
    assert.ok(technical?.type === "collapsible");
    assert.equal(technical.label, "اطلاعات فنی");

    const isShownFor = (status: string) => (
      cancellation.admin?.condition?.({ status }, {}, { blockData: {}, operation: "update", path: [], user: null })
    );

    assert.equal(isShownFor("cancelled"), true);
    assert.equal(isShownFor("paid"), false);
  });

  test(`nothing of ${slug} stands beside the form`, async () => {
    const config = await configPromise;
    const fields = config.collections.find((collection) => collection.slug === slug)?.fields ?? [];
    const beside = fields.filter(({ admin }) => admin && "position" in admin && admin.position === "sidebar");

    assert.deepEqual(beside, []);
  });
}

test("every form goes to its first wrong field after a refused save, and keeps the slots of its own", async () => {
  const { collections, globals } = await configPromise;
  const step = "@/admin/fields/first-wrong-field.comp.client#FirstWrongField";
  // Payload adds its own entities after the plugins.
  const isOurs = ({ slug }: { slug: string }) => !slug.startsWith("payload-");
  const slots = [
    ...collections.filter(isOurs).map(({ admin, slug }) => [slug, admin.components?.edit] as const),
    ...globals.filter(isOurs).map(({ admin, slug }) => [slug, admin.components.elements] as const),
  ];

  for (const [slug, slot] of slots) assert.ok(slot?.beforeDocumentControls?.includes(step), slug);

  const [presented] = (await adminPresentationPlugin({
    collections: [{ slug: "things", admin: { components: { edit: { beforeDocumentControls: ["@/a#A"], SaveButton: "@/b#B" } } }, fields: [] }, ...await sdkCollections()],
  } as unknown as Config)).collections ?? [];

  assert.deepEqual(presented?.admin?.components?.edit, {
    beforeDocumentControls: ["@/a#A", step],
    SaveButton: "@/b#B",
  });
});

// Payload writes «ID» in the search box, the tab and the way back of a list whose title is the number of the entry.
test("a request to return goods is called by its order number", async () => {
  const returns = (await configPromise).collections.find(({ slug }) => slug === "order-returns");
  const title = returns?.flattenedFields.find(({ name }) => name === returns.admin.useAsTitle);

  assert.partialDeepStrictEqual(title, { label: "شماره سفارش", type: "text", virtual: "order.number" });
});

test("the title of a page and a relationship to it are read in the same direction", async () => {
  const { collections } = await configPromise;
  const theme = await readFile(new URL("../../admin/theme/controls.css", import.meta.url), "utf8");
  const [, titles = ""] = /:has\(\s*> :is\((?<slugs>[^)]*)\)\s*\)\s*\{\s*--title-direction: ltr;/u.exec(theme) ?? [];
  const inTheme = [...titles.matchAll(/\.collection-edit--(?<slug>[\w-]+)/gu)].map(({ groups }) => groups?.slug);
  const inFields = collections.map(({ slug }) => slug).filter((slug) => {
    const [field] = attachFieldComponents([{ name: "other", relationTo: slug, type: "relationship" }]);

    return field?.admin && "className" in field.admin && field.admin.className?.split(" ").includes("ltr-field");
  });

  assert.ok(inFields.length > 0);
  assert.deepEqual(inTheme.toSorted(), inFields.toSorted());
});

test("support does not see the refunds of a payment, which only an admin may read", async () => {
  const config = await configPromise;
  const payments = config.collections.find(({ slug }) => slug === "payments");
  const around = payments?.fields.find((field) => (
    "fields" in field && field.fields.some((child) => "name" in child && child.name === "refunds")
  ));
  const isShownTo = (user: unknown) => (
    around?.admin?.condition?.({}, {}, { blockData: {}, operation: "update", path: [], user } as never)
  );

  assert.equal(isShownTo(fixtureStaffUser("employee")), false);
  assert.equal(isShownTo(fixtureStaffUser("admin")), true);
  assert.equal(isShownTo({ active: true, collection: "service-accounts", id: 1, scopes: [] }), true);
  assert.equal(isShownTo(null), true);
});

async function refusalOf(slug: string, fieldPath: string, value: unknown): Promise<ValidationError> {
  const config = await configPromise;
  const i18n = await initI18n({ config: config.i18n, context: "api", language: "fa" });
  const req = { i18n, t: i18n.t } as unknown as PayloadRequest;
  const entity = [...config.collections, ...config.globals].find((candidate) => candidate.slug === slug);
  const hooks: FieldHook[] = [];

  mapFields(entity?.fields ?? [], (field, path) => {
    if (path === fieldPath && "hooks" in field) {
      hooks.push(...field.hooks?.beforeValidate ?? []);
    }

    return field;
  });
  assert.ok(hooks.length > 0, `${slug}.${fieldPath} has hooks`);

  try {
    for (const hook of hooks) {
      await hook({ path: fieldPath.split("."), req, value } as Parameters<FieldHook>[0]);
    }
  }
  catch (error) {
    assert.ok(error instanceof ValidationError);

    return error;
  }

  return assert.fail(`${slug}.${fieldPath} accepted the value`);
}

test("a refused field is named in Persian", async () => {
  const refusal = await refusalOf("discounts", "basisPoints", Number.NaN);

  assert.equal(refusal.message, "این بخش را درست کنید: درصد تخفیف");
  assert.deepEqual(refusal.data.errors, [
    { label: "درصد تخفیف", message: "«درصد تخفیف» باید عدد باشد؛ مثلاً ۱۲.", path: "basisPoints" },
  ]);
});

test("a schema's own message stays", async () => {
  const refusal = await refusalOf("orders", "trackingCode", "کدرهگیری");

  assert.equal(refusal.data.errors[0]?.message, "فقط حرف و عدد انگلیسی وارد کنید.");
});

test("a field that breaks two rules is named once, with the first sentence", async () => {
  const refusal = await refusalOf("orders", "trackingCode", "کد");

  assert.equal(refusal.message, "این بخش را درست کنید: کد رهگیری");
  assert.deepEqual(refusal.data.errors.map(({ message }) => message), [
    "«کد رهگیری» کوتاه است. حداقل ۳ حرف بنویسید.",
  ]);
});

test("a field inside a group of a global is named too", async () => {
  const refusal = await refusalOf("store-settings", "tax.rateBasisPoints", "abc");

  assert.equal(refusal.message, "این بخش را درست کنید: درصد مالیات");
  assert.deepEqual(refusal.data.errors, [
    { label: "درصد مالیات", message: "«درصد مالیات» باید عدد باشد؛ مثلاً ۱۲.", path: "tax.rateBasisPoints" },
  ]);
});

test("what the copy file has no sentence for is answered by zod in Persian", async () => {
  await configPromise;

  assert.equal(z.number().multipleOf(5).safeParse(3).error?.issues[0]?.message, "عدد نامعتبر: باید مضرب 5 باشد");
});

test("a refused mobile number or postal code is named like every other field", async () => {
  const phone = await refusalOf("customers", "phone", "0912");
  const postalCode = await refusalOf("addresses", "postalCode", "12");

  assert.equal(phone.message, "این بخش را درست کنید: شماره موبایل");
  assert.deepEqual(phone.data.errors, [
    { label: "شماره موبایل", message: "شماره موبایل معتبر نیست.", path: "phone" },
  ]);
  assert.equal(postalCode.message, "این بخش را درست کنید: کد پستی");
  assert.deepEqual(postalCode.data.errors, [
    { label: "کد پستی", message: "کد پستی درست نیست. ۱۰ رقم کد پستی واقعی را بنویسید.", path: "postalCode" },
  ]);
});
