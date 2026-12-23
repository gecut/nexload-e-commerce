import type { DocumentTabCondition } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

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
