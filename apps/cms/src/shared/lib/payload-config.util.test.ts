import type { DocumentTabCondition, FieldHook, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { initI18n } from "@payloadcms/translations";
import { ValidationError } from "payload";
import { z } from "zod";

import configPromise from "../../payload.config";
import { mapFields } from "./_map-fields.util";

test("payload config installs nexload preset plugins with Tehran timezone and fa fallback", async () => {
  const config = await configPromise;

  assert.ok(Array.isArray(config.plugins));
  assert.equal(config.plugins.length, 8);
  assert.equal(config.admin.timezones.defaultTimezone, "Asia/Tehran");
  assert.equal(config.i18n.fallbackLanguage, "fa");
});

test("payload config keeps the phone-as-username admin copy", async () => {
  const config = await configPromise;
  const translations = config.i18n.translations as {
    fa: {
      authentication: { username: string }
      error: { usernameOrPasswordIncorrect: string }
    }
  };

  assert.equal(translations.fa.authentication.username, "شماره همراه");
  assert.equal(
    translations.fa.error.usernameOrPasswordIncorrect,
    "شماره همراه یا رمز عبور اشتباه است.",
  );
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

test("payload config groups the admin nav by task, with logs apart from site settings", async () => {
  const config = await configPromise;
  const group = (slug: string) => config.collections.find((collection) => collection.slug === slug)?.admin.group;
  const globalGroup = (slug: string) => config.globals.find((global) => global.slug === slug)?.admin.group;

  assert.equal(group("orders"), "سفارش‌ها");
  assert.equal(group("sms-messages"), "گزارش‌ها و لاگ‌ها");
  assert.equal(group("payment-events"), "گزارش‌ها و لاگ‌ها");
  assert.equal(group("payment-methods"), "تنظیمات فروشگاه");
  assert.equal(group("staff"), "کاربران و دسترسی");
  assert.equal(globalGroup("store-settings"), "تنظیمات فروشگاه");
  assert.equal(globalGroup("navigation"), "محتوای سایت");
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

test("payload config keeps the declared order of hidden collections ahead of grouped ones", async () => {
  // Index names that collide are suffixed in collection order: wishlist-items must stay before reviews.
  const config = await configPromise;
  const position = (slug: string) => config.collections.findIndex((collection) => collection.slug === slug);

  assert.ok(position("wishlist-items") < position("reviews"));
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
        const cell = field.admin?.components?.Cell as
          | { clientProps?: { field?: { type?: string } }; path?: string }
          | undefined;
        const isJalali = cell?.path === "@nexload-sdk/payload-fields/admin/jalali-date-cell#JalaliDateCell"
          && cell.clientProps?.field?.type === "text";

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

  assert.equal(refusal.message, "فیلد زیر نامعتبر است: درصد تخفیف");
  assert.deepEqual(refusal.data.errors, [
    { label: "درصد تخفیف", message: "«درصد تخفیف» باید عدد باشد؛ مثلاً ۱۲.", path: "basisPoints" },
  ]);
});

test("a schema's own message stays", async () => {
  const refusal = await refusalOf("orders", "trackingCode", "کدرهگیری");

  assert.equal(refusal.data.errors[0]?.message, "فقط حروف و ارقام لاتین مجاز است.");
});

test("a field that breaks two rules is named once, with the first sentence", async () => {
  const refusal = await refusalOf("orders", "trackingCode", "کد");

  assert.equal(refusal.message, "فیلد زیر نامعتبر است: کد رهگیری مرسوله");
  assert.deepEqual(refusal.data.errors.map(({ message }) => message), [
    "«کد رهگیری مرسوله» کوتاه است. حداقل ۳ حرف بنویسید.",
  ]);
});

test("a field inside a group of a global is named too", async () => {
  const refusal = await refusalOf("store-settings", "tax.rateBasisPoints", "abc");

  assert.equal(refusal.message, "فیلد زیر نامعتبر است: درصد مالیات");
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

  assert.equal(phone.message, "فیلد زیر نامعتبر است: شماره همراه");
  assert.deepEqual(phone.data.errors, [
    { label: "شماره همراه", message: "شماره همراه معتبر نیست.", path: "phone" },
  ]);
  assert.equal(postalCode.message, "فیلد زیر نامعتبر است: کدپستی");
  assert.deepEqual(postalCode.data.errors, [
    { label: "کدپستی", message: "کدپستی باید ۱۰ رقم معتبر باشد.", path: "postalCode" },
  ]);
});
