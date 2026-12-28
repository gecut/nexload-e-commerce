import assert from "node:assert/strict";
import test from "node:test";

import { normalizeIranLandline } from "@nexload-sdk/persian/identity";

import { contactChannelHref, normalizeContactHandle } from "./contact-channel-handle.util";
import { contactChannelKinds } from "./contact-channels.entity";

test("instagram URL with query becomes the bare username", () => {
  assert.deepEqual(normalizeContactHandle("instagram", "https://www.instagram.com/sampleshop/?hl=fa"), { ok: true, handle: "sampleshop", });
});

test("telegram drops the leading at sign", () => {
  assert.deepEqual(normalizeContactHandle("telegram", "@sampleshop"), { ok: true, handle: "sampleshop", });
});

test("telegram URL becomes the bare username", () => {
  assert.deepEqual(normalizeContactHandle("telegram", "https://t.me/sampleshop"), { ok: true, handle: "sampleshop", });
});

test("soroush URL on splus.ir becomes the bare username", () => {
  assert.deepEqual(normalizeContactHandle("soroush", "https://splus.ir/sampleshop"), { ok: true, handle: "sampleshop", });
});

test("youtube handle URL keeps the name without its at sign", () => {
  assert.deepEqual(normalizeContactHandle("youtube", "https://www.youtube.com/@sampleshop"), { ok: true, handle: "sampleshop", });
});

test("twitter.com is an X host alias", () => {
  assert.deepEqual(normalizeContactHandle("x", "https://twitter.com/sampleshop"), { ok: true, handle: "sampleshop", });
});

test("linkedin keeps the company or in path", () => {
  assert.deepEqual(normalizeContactHandle("linkedin", "https://www.linkedin.com/company/sample-shop/"), { ok: true, handle: "company/sample-shop", });
  assert.equal(normalizeContactHandle("linkedin", "sampleshop").ok, false);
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
    instagram: ["sampleshop", "https://instagram.com/sampleshop"],
    telegram: ["sampleshop", "https://t.me/sampleshop"],
    whatsapp: ["+989123456789", "https://wa.me/989123456789"],
    eitaa: ["sampleshop", "https://eitaa.com/sampleshop"],
    bale: ["sampleshop", "https://ble.ir/sampleshop"],
    rubika: ["sampleshop", "https://rubika.ir/sampleshop"],
    soroush: ["sampleshop", "https://splus.ir/sampleshop"],
    aparat: ["sampleshop", "https://www.aparat.com/sampleshop"],
    linkedin: ["company/sampleshop", "https://www.linkedin.com/company/sampleshop"],
    youtube: ["sampleshop", "https://www.youtube.com/@sampleshop"],
    x: ["sampleshop", "https://x.com/sampleshop"],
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
