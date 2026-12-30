import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";

import { signedInEvent } from "@/shared/lib";

import { useAccountSecurity } from "./security.feature.client";

const sent = { expiresAt: "2026-12-30T08:02:00.000Z" };

/** `news` holds what the page heard, in order: the change itself, and that the member data must load again. */
async function run(answers: Record<string, unknown> = {}) {
  const news: string[] = [];
  const page = await runFeature(
    () => useAccountSecurity({ onPasswordSet: () => void news.push("password"), onPhoneChanged: (phone) => void news.push(phone) }),
    { answers },
  );

  window.addEventListener(signedInEvent, () => void news.push("signed in"));

  return { news, page };
}

test("a changed number is told at its own card, and the rest of the page loads the member again", async () => {
  const { news, page } = await run();

  await page.act(({ phoneChanged }) => phoneChanged("+989121111111"));

  assert.deepEqual(news, ["+989121111111", "signed in"]);
  assert.deepEqual(page.now.results, { password: null, phone: "شماره شما عوض شد. از این به بعد با شماره تازه وارد شوید." });
  await page.close();
});

test("a new password is told at its own card, until a card is opened again", async () => {
  const { news, page } = await run();

  await page.act(({ passwordChanged }) => passwordChanged());
  assert.deepEqual(news, ["password", "signed in"]);
  assert.deepEqual(page.now.results, { password: "رمز تازه ذخیره شد.", phone: null });
  await page.act(({ clearResults }) => clearResults());

  assert.deepEqual(page.now.results, { password: null, phone: null });
  await page.close();
});

test("a code to the old number proves nothing for the new one, so the next change sends another", async () => {
  const { page } = await run({ "POST /auth/identity/code": sent });

  await page.act(({ identity }) => identity.send());
  await page.act(({ identity }) => identity.send());
  assert.equal(page.calls.length, 1);
  await page.act(({ phoneChanged }) => phoneChanged("+989121111111"));
  await page.act(({ identity }) => identity.send());

  assert.equal(page.calls.length, 2);
  await page.close();
});

test("the member can read before a change what it does to the other devices", async () => {
  const { page } = await run();

  assert.equal(
    page.now.explanation,
    "با هر تغییر، از دستگاه‌های دیگر خارج می‌شوید و در همین دستگاه می‌مانید. خبر تغییر را هم پیامک می‌کنیم؛ برای تغییر شماره، به شماره قبلی.",
  );
  await page.close();
});
