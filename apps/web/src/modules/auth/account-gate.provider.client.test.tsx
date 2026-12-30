import assert from "node:assert/strict";
import test from "node:test";

import { runLook } from "@test/run-look";

import { useAccountGate } from "@/shared/lib/client";

import { AccountGateProvider } from "./account-gate.provider.client";

// The gate loads its dialog with the first press. Loaded here, so that no test waits for the disk.
await import("./_account-gate-dialog.comp.client");

function Opener() {
  const openGate = useAccountGate();

  return <button onClick={() => openGate({ onSignedIn: () => undefined, reason: "wishlist" })} type="button">افزودن به علاقه‌مندی‌ها</button>;
}

test("a gate that is closed and opened again goes on with the code that was sent", async () => {
  const page = await runLook(<AccountGateProvider><Opener /></AccountGateProvider>, {
    answers: { "POST /auth/otp/request": { challengeToken: "token-1", expiresAt: "2026-12-30T10:00:00.000Z" } },
  });
  const askForCode = async () => {
    await page.press("افزودن به علاقه‌مندی‌ها");
    await page.press("ادامه با شماره موبایل");
    await page.type('input[autocomplete="tel"]', "09121234567");
    await page.press("دریافت کد تأیید");
    assert.match(page.text(), /ویرایش شماره/);
  };

  await askForCode();
  await page.press("بستن");
  await askForCode();

  // The shop would refuse a second code within the minute.
  assert.equal(page.calls.length, 1);
  await page.close();
});

test("a new customer at the name is a member already, so nothing leads back to the invitation", async () => {
  const page = await runLook(<AccountGateProvider><Opener /></AccountGateProvider>, {
    answers: {
      "POST /auth/otp/request": { challengeToken: "token-3", expiresAt: "2026-12-30T10:00:00.000Z" },
      "POST /auth/otp/verify": { isNewCustomer: true, requiresProfileCompletion: true, userId: 9 },
    },
  });

  await page.press("افزودن به علاقه‌مندی‌ها");
  await page.press("ادامه با شماره موبایل");
  assert.ok(page.button("بازگشت"));
  await page.type('input[autocomplete="tel"]', "09121234568");
  await page.press("دریافت کد تأیید");
  await page.type("input#otp-input", "123456");

  assert.match(page.text(), /نام خانوادگی/);
  assert.throws(() => page.button("بازگشت"));
  await page.close();
});
