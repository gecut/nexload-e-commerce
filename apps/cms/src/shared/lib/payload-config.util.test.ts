import assert from "node:assert/strict";
import test from "node:test";

import { shopPaymentMethodTypes } from "../../modules/payments/payment-plugin.config";
import configPromise from "../../payload.config";

test("payload config installs nexload preset plugins with Tehran timezone and fa fallback", async () => {
  const config = await configPromise;

  assert.ok(Array.isArray(config.plugins));
  assert.equal(config.plugins.length, 7);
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

test("production offers only the zibal payment method type", () => {
  assert.deepEqual(shopPaymentMethodTypes("production").map(({ type, }) => type), ["zibal"]);
});

test("outside production the mock payment method type is offered too", () => {
  for (const nodeEnv of ["development", "test"]) {
    assert.deepEqual(shopPaymentMethodTypes(nodeEnv).map(({ type, }) => type), ["zibal", "mock"]);
  }
});
