import assert from "node:assert/strict";
import test from "node:test";

import { normalizeIranLandline } from "@nexload-sdk/persian/identity";

import { contactChannelHref, normalizeContactHandle } from "./contact-channel-handle.util";
import { contactChannelKinds } from "./contact-channels.entity";

test("instagram URL with query becomes the bare username", () => {
  assert.deepEqual(normalizeContactHandle("instagram", "https://www.instagram.com/kolahatbox/?hl=fa"), { ok: true, handle: "kolahatbox", });
});

test("telegram drops the leading at sign", () => {
  assert.deepEqual(normalizeContactHandle("telegram", "@kolahatbox"), { ok: true, handle: "kolahatbox", });
});

test("telegram URL becomes the bare username", () => {
  assert.deepEqual(normalizeContactHandle("telegram", "https://t.me/kolahatbox"), { ok: true, handle: "kolahatbox", });
});

test("soroush URL on splus.ir becomes the bare username", () => {
  assert.deepEqual(normalizeContactHandle("soroush", "https://splus.ir/kolahatbox"), { ok: true, handle: "kolahatbox", });
});

test("youtube handle URL keeps the name without its at sign", () => {
  assert.deepEqual(normalizeContactHandle("youtube", "https://www.youtube.com/@kolahatbox"), { ok: true, handle: "kolahatbox", });
});

test("twitter.com is an X host alias", () => {
  assert.deepEqual(normalizeContactHandle("x", "https://twitter.com/kolahatbox"), { ok: true, handle: "kolahatbox", });
});

test("linkedin keeps the company or in path", () => {
  assert.deepEqual(normalizeContactHandle("linkedin", "https://www.linkedin.com/company/kolahat-box/"), { ok: true, handle: "company/kolahat-box", });
  assert.equal(normalizeContactHandle("linkedin", "kolahat").ok, false);
});

test("telegram rejects a too short username", () => {
  assert.equal(normalizeContactHandle("telegram", "abc").ok, false);
});

test("social handle message names the kind", () => {
  assert.deepEqual(normalizeContactHandle("telegram", "abc"), { ok: false, message: "نام کاربری یا لینک تلگرام درست نیست.", });
});

test("phone with Persian digits and spaces is stored as E.164", () => {
  assert.deepEqual(normalizeContactHandle("phone", "۰۹۱۲ ۳۴۵ ۶۷۸۹"), { ok: true, handle: "+989123456789", });
});

test("phone accepts +98 form", () => {
  assert.deepEqual(normalizeContactHandle("phone", "+98 912 345 6789"), { ok: true, handle: "+989123456789", });
});

test("phone accepts a landline in the package canonical form", () => {
  const result = normalizeContactHandle("phone", "021-88776655");

  assert.deepEqual(result, { ok: true, handle: normalizeIranLandline("021-88776655"), });
});

test("phone rejects garbage", () => {
  assert.deepEqual(normalizeContactHandle("phone", "123"), { ok: false, message: "شماره تلفن معتبر نیست.", });
});

test("whatsapp rejects a landline", () => {
  assert.deepEqual(normalizeContactHandle("whatsapp", "02188776655"), { ok: false, message: "برای واتس‌اپ، شماره موبایل وارد کنید.", });
});

test("whatsapp accepts a mobile", () => {
  assert.deepEqual(normalizeContactHandle("whatsapp", "09123456789"), { ok: true, handle: "+989123456789", });
});

test("email is trimmed and lowercased", () => {
  assert.deepEqual(normalizeContactHandle("email", " Support@Example.com "), { ok: true, handle: "support@example.com", });
});

test("email rejects a bad address", () => {
  assert.deepEqual(normalizeContactHandle("email", "nope"), { ok: false, message: "ایمیل معتبر نیست.", });
});

test("hrefs per kind", () => {
  const expected = {
    instagram: ["kolahatbox", "https://instagram.com/kolahatbox"],
    telegram: ["kolahatbox", "https://t.me/kolahatbox"],
    whatsapp: ["+989123456789", "https://wa.me/989123456789"],
    eitaa: ["kolahatbox", "https://eitaa.com/kolahatbox"],
    bale: ["kolahatbox", "https://ble.ir/kolahatbox"],
    rubika: ["kolahatbox", "https://rubika.ir/kolahatbox"],
    soroush: ["kolahatbox", "https://splus.ir/kolahatbox"],
    aparat: ["kolahatbox", "https://www.aparat.com/kolahatbox"],
    linkedin: ["company/kolahat", "https://www.linkedin.com/company/kolahat"],
    youtube: ["kolahatbox", "https://www.youtube.com/@kolahatbox"],
    x: ["kolahatbox", "https://x.com/kolahatbox"],
    phone: ["+989123456789", "tel:+989123456789"],
    email: ["a@b.com", "mailto:a@b.com"],
  } as const;

  for (const kind of contactChannelKinds) {
    const [handle, href] = expected[kind];

    assert.equal(contactChannelHref(kind, handle), href, kind);
  }
});

test("a pasted profile link without a scheme keeps only the username", () => {
  assert.deepEqual(normalizeContactHandle("instagram", "instagram.com/nexload.shop"), { ok: true, handle: "nexload.shop", });
  assert.deepEqual(normalizeContactHandle("telegram", "t.me/nexload"), { ok: true, handle: "nexload", });
});

test("the mobile and www hosts are stripped, with or without a scheme", () => {
  assert.deepEqual(normalizeContactHandle("instagram", "m.instagram.com/nexload.shop"), { ok: true, handle: "nexload.shop", });
  assert.deepEqual(normalizeContactHandle("instagram", "https://m.instagram.com/nexload.shop/"), { ok: true, handle: "nexload.shop", });
  assert.deepEqual(normalizeContactHandle("instagram", "www.instagram.com/nexload.shop"), { ok: true, handle: "nexload.shop", });
});

test("telegram.me is a Telegram host alias", () => {
  assert.deepEqual(normalizeContactHandle("telegram", "telegram.me/nexload"), { ok: true, handle: "nexload", });
  assert.deepEqual(normalizeContactHandle("telegram", "https://telegram.me/nexload"), { ok: true, handle: "nexload", });
});
