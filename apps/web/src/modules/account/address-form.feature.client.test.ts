import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";

import type { AddressPayload } from "./address.schema";
import type { AccountAddress } from "./profile.types";

import { useAccountAddressForm } from "./address-form.feature.client";

const saved = {
  addressLine: "خیابان آزادی، کوچه ۱۲",
  city: "تهران",
  fullAddress: "خیابان آزادی، کوچه ۱۲",
  id: 3,
  label: "خانه",
  phone: "+989123456789",
  plaque: "14",
  postalCode: "1234567890",
  province: "تهران",
  receiverName: "علی محمدی",
  recipientFirstName: "علی",
  recipientLastName: "محمدی",
  recipientPhone: "+989123456789",
  unit: null,
} as unknown as AccountAddress;

async function run(address?: AccountAddress) {
  const sent: AddressPayload[] = [];
  const page = await runFeature(() => useAccountAddressForm({ address, onSubmit: (payload) => void sent.push(payload) }));

  return { page, sent };
}

test("a filled form is sent in the form that the shop stores", async () => {
  const { page, sent } = await run();

  await page.act(({ selectProvince, set }) => {
    set("addressLine", "خیابان آزادی، کوچه ۱۲");
    set("city", " تهران ");
    set("plaque", "۱۴");
    set("postalCode", "۱۲۳۴۵-۶۷۸۹۰");
    set("recipientFirstName", "علی");
    set("recipientLastName", "محمدی");
    set("recipientPhone", "۰۹۱۲۳۴۵۶۷۸۹");
    selectProvince(page.now.provinces.find(({ label }) => label === "تهران")?.id ?? null);
  });
  assert.equal(page.now.values.province, "تهران");
  assert.equal(page.now.provinceId, page.now.provinces.find(({ label }) => label === "تهران")?.id);
  await page.act(({ submit }) => submit());

  assert.deepEqual(sent, [
    {
      addressLine: "خیابان آزادی، کوچه ۱۲",
      city: "تهران",
      fullAddress: "خیابان آزادی، کوچه ۱۲",
      label: null,
      phone: "+989123456789",
      plaque: "۱۴",
      postalCode: "1234567890",
      province: "تهران",
      receiverName: "علی محمدی",
      recipientFirstName: "علی",
      recipientLastName: "محمدی",
      recipientPhone: "+989123456789",
      unit: null,
    },
  ]);
  assert.deepEqual(Object.values(page.now.errors).filter(Boolean), []);
  await page.close();
});

test("an incomplete form is not sent, and a corrected field loses only its own error", async () => {
  const { page, sent } = await run();

  await page.act(({ submit }) => submit());
  assert.deepEqual(sent, []);
  assert.deepEqual(Object.keys(page.now.errors).sort(), [
    "addressLine",
    "city",
    "plaque",
    "postalCode",
    "province",
    "recipientFirstName",
    "recipientLastName",
    "recipientPhone",
  ]);
  assert.equal(page.now.errors.city, "شهر را وارد کنید.");
  await page.act(({ set }) => set("city", "کرج"));

  assert.equal(page.now.errors.city, undefined);
  assert.equal(page.now.errors.plaque, "پلاک را وارد کنید.");
  await page.close();
});

test("an address that is changed starts with its values, and a cleared province is asked for again", async () => {
  const { page, sent } = await run(saved);

  assert.equal(page.now.values.recipientFirstName, "علی");
  assert.equal(page.now.values.label, "خانه");
  await page.act(({ selectProvince }) => selectProvince(null));
  assert.equal(page.now.provinceId, null);
  await page.act(({ submit }) => submit());

  assert.deepEqual(page.now.errors, { province: "استان را از فهرست انتخاب کنید." });
  assert.deepEqual(sent, []);
  await page.close();
});

test("a phone number takes digits only", async () => {
  const { page } = await run();

  await page.act(({ set }) => set("recipientPhone", "0912-345 6789x"));

  assert.equal(page.now.values.recipientPhone, "09123456789");
  await page.close();
});
