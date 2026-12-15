import assert from "node:assert/strict";
import test from "node:test";

import configPromise from "../../payload.config";

test("payload config installs nexload preset plugins with Tehran timezone and fa fallback", async () => {
  const config = await configPromise;

  assert.ok(Array.isArray(config.plugins));
  assert.equal(config.plugins.length, 6);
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
