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

  assert.equal(localized.admin?.description, "شماره‌ها و شبکه‌های اجتماعی فروشگاه. برای هر کدام تعیین کنید کجای سایت دیده شود.");
  assert.equal(channels.label, "راه‌های ارتباطی");
  assert.equal(fieldNamed(rows, "handle").label, "نام کاربری، شماره یا ایمیل");
  assert.equal(fieldNamed(localized.fields, "bannerText").label, "متن نوار بالای سایت");
  assert.equal(
    fieldNamed(localized.fields, "bannerText").admin?.description,
    "این متن بالای همه صفحه‌ها دیده می‌شود. برای برداشتن نوار، خالی بگذارید.",
  );
  assert.equal(rows.some((row) => "name" in row && row.name === "bannerText"), false);
  assert.equal(fieldNamed(rows, "placements").label, "محل نمایش در سایت");
  assert.equal(fieldNamed(rows, "handle").admin?.description, "لینک صفحه را هم می‌توانید وارد کنید.");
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
