import type { Field } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { ContactChannelsGlobal } from "@/modules/content/contact-channels.global";

import { localizeCollection, localizeGlobal } from "./admin-localization.util";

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
  assert.equal(fieldNamed(localized.fields, "bannerText").label, "متن بنر اطلاع‌رسانی");
  assert.equal(
    fieldNamed(localized.fields, "bannerText").admin?.description,
    "پیام نوار بالای صفحه؛ اگر خالی باشد بنر نمایش داده نمی‌شود. آیکون شبکه‌هایی که «بنر بالای صفحه» را دارند کنار آن می‌آید.",
  );
  assert.equal(rows.some((row) => "name" in row && row.name === "bannerText"), false);
  assert.equal(fieldNamed(rows, "placements").label, "محل نمایش");
  assert.equal(fieldNamed(rows, "handle").admin?.description, undefined);
});

test("a bare field name brings no help text", () => {
  const { fields } = localizeCollection({
    fields: [
      { admin: {}, name: "status", type: "text" },
      { admin: { description: "متن خود فیلد" }, name: "title", type: "text" },
    ],
    slug: "x",
  });

  assert.equal(fieldNamed(fields, "status").admin?.description, undefined);
  assert.equal(fieldNamed(fields, "title").admin?.description, "متن خود فیلد");
});
