import type { Field } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { ContactChannelsGlobal } from "@/modules/content/contact-channels.global";

import { localizeGlobal } from "./admin-localization.util";

type NamedField = Field & { admin?: { description?: unknown }; fields?: Field[]; label?: unknown; name: string };

function fieldNamed(fields: readonly Field[], name: string): NamedField {
  const found = fields.find((field) => "name" in field && field.name === name);

  assert.ok(found, `field ${name} exists`);

  return found as NamedField;
}

test("the contact channels global has Persian labels and descriptions", () => {
  const localized = localizeGlobal(ContactChannelsGlobal);
  const channels = fieldNamed(localized.fields, "channels");
  const rows = channels.fields ?? [];

  assert.equal(localized.admin?.description, "راه‌های ارتباطی فروشگاه و جاهایی از سایت که هر کدام نمایش داده می‌شود.");
  assert.equal(channels.label, "کانال‌ها");
  assert.equal(fieldNamed(rows, "handle").label, "شناسه");
  assert.equal(fieldNamed(rows, "bannerText").label, "متن بنر");
  assert.equal(fieldNamed(rows, "placements").label, "محل نمایش");
  assert.equal(
    fieldNamed(rows, "handle").admin?.description,
    "نام کاربری، شماره یا ایمیل؛ اگر لینک صفحه را بچسبانید، فقط نام کاربری ذخیره می‌شود.",
  );
});
