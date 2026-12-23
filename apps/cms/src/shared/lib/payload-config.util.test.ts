import assert from "node:assert/strict";
import test from "node:test";

import configPromise from "../../payload.config";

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
