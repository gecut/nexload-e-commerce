import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import type { AddressPayload } from "./address.schema";
import type { AccountAddress } from "./profile.types";

import { useAccountAddresses } from "./addresses.feature.client";

const home = { city: "تهران", fullAddress: "خیابان نمونه", id: 3, isDefault: true, phone: "+989120000000", postalCode: "1234567890", province: "تهران", receiverName: "مریم رضایی" } as unknown as AccountAddress;
const work = { ...home, id: 4, isDefault: false };
const payload: AddressPayload = {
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
};

const run = (initial: AccountAddress[], answers: Record<string, unknown> = {}) => runFeature(() => useAccountAddresses(initial), { answers });
const requests = (calls: Array<{ method: string; path: string }>) => calls.map(({ method, path }) => `${method} ${path}`);

test("a new address is saved, the form may close, and the list is read again", async () => {
  const page = await run([home], { "GET /customers/addresses": [home, work], "POST /customers/addresses": work });
  let isDone: boolean | undefined;

  await page.act(async ({ save }) => {
    isDone = await save(null, payload);
  });

  assert.equal(isDone, true);
  assert.deepEqual(requests(page.calls), ["POST /customers/addresses", "GET /customers/addresses"]);
  assert.deepEqual(page.calls[0]?.body, payload);
  assert.deepEqual(page.now.addresses.map(({ id }) => id), [3, 4]);
  assert.deepEqual(page.now.notice, { text: "نشانی ذخیره شد.", tone: "success" });
  assert.equal(page.now.isSaving, false);
  await page.close();
});

test("a changed address is saved under its own number", async () => {
  const page = await run([home, work], { "GET /customers/addresses": [home, work], "PATCH /customers/addresses/4": work });

  await page.act(({ save }) => save(4, payload));

  assert.deepEqual(requests(page.calls), ["PATCH /customers/addresses/4", "GET /customers/addresses"]);
  assert.deepEqual(page.calls[0]?.body, payload);
  await page.close();
});

test("the form may close as soon as the address is saved, and stays pending until the list is there", async () => {
  let answer = (_value: unknown) => {};
  const page = await run([], { "GET /customers/addresses": () => new Promise((resolve) => (answer = resolve)), "POST /customers/addresses": home });
  let isDone: boolean | undefined;

  await page.act(async ({ save }) => {
    isDone = await save(null, payload);
  });
  assert.equal(isDone, true);
  assert.equal(page.now.isSaving, true);
  assert.equal(page.now.notice, null);
  await page.act(() => answer([home]));

  assert.equal(page.now.isSaving, false);
  assert.deepEqual(page.now.addresses.map(({ id }) => id), [3]);
  await page.close();
});

test("a refused address keeps the form open and tells the reason", async () => {
  const page = await run([home], { "POST /customers/addresses": refusal(400, "BAD_REQUEST", "کد پستی معتبر نیست.") });
  let isDone: boolean | undefined;

  await page.act(async ({ save }) => {
    isDone = await save(null, payload);
  });

  assert.equal(isDone, false);
  assert.deepEqual(requests(page.calls), ["POST /customers/addresses"]);
  assert.deepEqual(page.now.notice, { text: "کد پستی معتبر نیست.", tone: "danger" });
  assert.deepEqual(page.now.addresses, [home]);
  assert.equal(page.now.isSaving, false);
  await page.act(({ clearNotice }) => clearNotice());

  assert.equal(page.now.notice, null);
  await page.close();
});

test("another address becomes the default, and the row actions wait for it", async () => {
  let answer = (_value: unknown) => {};
  const page = await run([home, work], {
    "GET /customers/addresses": [{ ...home, isDefault: false }, { ...work, isDefault: true }],
    "POST /customers/addresses/4/default": () => new Promise((resolve) => (answer = resolve)),
  });

  await page.act(({ setDefault }) => setDefault(4));
  assert.equal(page.now.pendingAddressId, 4);
  await page.act(() => answer({ success: true }));

  assert.deepEqual(requests(page.calls), ["POST /customers/addresses/4/default", "GET /customers/addresses"]);
  assert.deepEqual(page.now.addresses.map(({ isDefault }) => isDefault), [false, true]);
  assert.deepEqual(page.now.notice, { text: "نشانی پیش‌فرض تغییر کرد.", tone: "success" });
  assert.equal(page.now.pendingAddressId, null);
  await page.close();
});

test("a refused default leaves the list as it is", async () => {
  const page = await run([home, work], { "POST /customers/addresses/4/default": refusal(404, "NOT_FOUND", "نشانی پیدا نشد.") });

  await page.act(({ setDefault }) => setDefault(4));

  assert.deepEqual(page.now.notice, { text: "نشانی پیدا نشد.", tone: "danger" });
  assert.deepEqual(page.now.addresses, [home, work]);
  assert.equal(page.now.pendingAddressId, null);
  await page.close();
});

test("a deleted address leaves the list", async () => {
  const page = await run([home, work], { "DELETE /customers/addresses/4": { success: true }, "GET /customers/addresses": [home] });
  let isDone: boolean | undefined;

  await page.act(async ({ remove }) => {
    isDone = await remove(4);
  });

  assert.equal(isDone, true);
  assert.deepEqual(requests(page.calls), ["DELETE /customers/addresses/4", "GET /customers/addresses"]);
  assert.deepEqual(page.now.addresses, [home]);
  assert.deepEqual(page.now.notice, { text: "نشانی حذف شد.", tone: "success" });
  assert.equal(page.now.pendingAddressId, null);
  await page.close();
});

test("a refused deletion keeps the question open and the address in the list", async () => {
  const page = await run([home, work], { "DELETE /customers/addresses/4": refusal(409, "CONFLICT", "این نشانی حذف نمی‌شود.") });
  let isDone: boolean | undefined;

  await page.act(async ({ remove }) => {
    isDone = await remove(4);
  });

  assert.equal(isDone, false);
  assert.deepEqual(page.now.notice, { text: "این نشانی حذف نمی‌شود.", tone: "danger" });
  assert.deepEqual(page.now.addresses, [home, work]);
  assert.equal(page.now.pendingAddressId, null);
  await page.close();
});

test("a second press while an address is saved or deleted sends nothing", async () => {
  const waiting = () => new Promise(() => {});
  const page = await run([home, work], { "DELETE /customers/addresses/4": waiting, "POST /customers/addresses": waiting });

  await page.act(({ save }) => save(null, payload));
  await page.act(({ save }) => save(null, payload));
  await page.act(({ remove }) => remove(4));
  await page.act(({ remove }) => remove(4));
  await page.act(({ setDefault }) => setDefault(4));

  assert.deepEqual(requests(page.calls), ["POST /customers/addresses", "DELETE /customers/addresses/4"]);
  await page.close();
});

test("the member can read what the default address is for", async () => {
  const page = await run([home]);

  assert.equal(page.now.explanation, "نشانی پیش‌فرض در شروع تسویه حساب انتخاب می‌شود.");
  await page.close();
});

const outOfReach = refusal(503, "SERVICE_UNAVAILABLE", "بعداً تلاش کنید.");

for (const [what, change, done] of [
  ["saved", "POST /customers/addresses", "نشانی ذخیره شد"],
  ["deleted", "DELETE /customers/addresses/4", "نشانی حذف شد"],
  ["default", "POST /customers/addresses/4/default", "نشانی پیش‌فرض تغییر کرد"],
] as const) {
  test(`a ${what} address whose list could not be read again says both`, async () => {
    const page = await run([home, work], { [change]: work, "GET /customers/addresses": outOfReach });

    await page.act(({ remove, save, setDefault }) => (what === "saved" ? save(null, payload) : what === "deleted" ? remove(4) : setDefault(4)));

    assert.deepEqual(page.now.notice, { text: `${done}، اما فهرست تازه خوانده نشد. صفحه را دوباره باز کنید.`, tone: "warning" });
    assert.equal(page.now.isSaving, false);
    assert.equal(page.now.pendingAddressId, null);
    await page.close();
  });
}
