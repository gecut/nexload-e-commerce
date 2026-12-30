import assert from "node:assert/strict";
import test from "node:test";

import { refusal } from "@test/run-feature";
import { runLook } from "@test/run-look";

import { UnifiedAuthCard } from "./unified-auth-card.comp.client";

const challenge = { challengeToken: "token-1", expiresAt: "2026-12-30T10:00:00.000Z" };
const phoneField = 'input[name="phone"]';
const codeField = "input#otp-input";
const hasFocus = (selector: string) => document.activeElement?.matches(selector) ?? false;

async function atTheCode(answers: Record<string, unknown> = {}) {
  const page = await runLook(<UnifiedAuthCard />, { answers: { "POST /auth/otp/request": challenge, ...answers } });

  await page.type(phoneField, "09121234567");
  await page.press("دریافت کد تأیید");

  return page;
}

test("the way back to the number leads the focus to its field", async () => {
  const page = await atTheCode();

  await page.press("ویرایش شماره");

  assert.ok(hasFocus(phoneField));
  await page.close();
});

test("a refused code gives the focus back to its field, which was locked while the shop checked it", async () => {
  const page = await atTheCode({ "POST /auth/otp/verify": refusal(401, "UNAUTHORIZED", "ابتدا وارد شوید.") });

  await page.act(() => document.querySelector<HTMLInputElement>(codeField)?.focus());
  await page.type(codeField, "111111");
  assert.match(page.text(), /کد درست نیست/);

  assert.ok(hasFocus(codeField));
  await page.close();
});

test("another code takes its button away, and the focus goes to the field", async () => {
  const readClock = Date.now;
  const page = await atTheCode();

  try {
    // The next minute by the clock.
    const later = readClock() + 61_000;

    Date.now = () => later;
    await page.act(() => document.dispatchEvent(new Event("visibilitychange")));
    await page.act(() => page.button("ارسال دوباره").focus());
    await page.press("ارسال دوباره");

    assert.doesNotMatch(page.text(), /ارسال دوباره$/);
    assert.ok(hasFocus(codeField));
  } finally {
    Date.now = readClock;
    await page.close();
  }
});
