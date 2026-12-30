import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import { signedInEvent } from "@/shared/lib";

import { usePasswordResetForm } from "./password-reset-form.feature.client";

const challenge = { challengeToken: "token-3", expiresAt: "2026-12-30T10:00:00.000Z" };
const member = { requiresProfileCompletion: false, userId: 8 };

const run = (answers: Record<string, unknown> = {}, url = "http://localhost:3000/auth/reset-password") =>
  runFeature(() => usePasswordResetForm(), { answers, url });

type Page = Awaited<ReturnType<typeof run>>;

async function askForCode(page: Page) {
  await page.act(({ setPhone }) => setPhone("09121234567"));
  await page.act(({ submit }) => submit());
}

async function sendPassword(page: Page, code: string, password: string) {
  await page.act(({ setCode, setPassword }) => {
    setCode(code);
    setPassword(password);
  });
  await page.act(({ submit }) => submit());
}

test("a code and a new password sign the customer in and lead to the return address", async () => {
  const page = await run(
    { "POST /auth/password/reset": member, "POST /auth/password/reset/request": challenge },
    "http://localhost:3000/auth/reset-password?return=%2Fcart",
  );

  window.addEventListener(signedInEvent, () => void page.router.push("signed in"));
  assert.equal(page.now.step, "phone");
  assert.equal(page.now.signInHref, "/auth?return=%2Fcart");
  await askForCode(page);
  assert.equal(page.now.step, "code");
  assert.equal(page.now.isPending, false);
  assert.deepEqual(page.now.notice, { text: "کد تأیید ارسال شد. کد ۶ رقمی و رمز جدید را وارد کنید.", tone: "info" });
  await sendPassword(page, "123456", "new-secret");

  assert.deepEqual(page.calls, [
    { body: { phone: "09121234567" }, method: "POST", path: "/auth/password/reset/request" },
    { body: { challengeToken: "token-3", code: "123456", password: "new-secret", phone: "09121234567" }, method: "POST", path: "/auth/password/reset" },
  ]);
  assert.deepEqual(page.router, ["signed in", "refresh", "push /cart"]);
  assert.equal(page.now.isPending, true);
  await page.close();
});

test("an incomplete phone number is not sent", async () => {
  const page = await run();

  assert.equal(page.now.signInHref, "/auth");
  await page.act(({ submit }) => submit());

  assert.deepEqual(page.now.notice, { text: "لطفاً شماره موبایل خود را به طور کامل وارد کنید.", tone: "danger" });
  assert.equal(page.now.isPending, false);
  assert.equal(page.now.step, "phone");
  assert.deepEqual(page.calls, []);
  await page.close();
});

test("a short code or password is not sent", async () => {
  const page = await run({ "POST /auth/password/reset/request": challenge });
  const missing = { text: "کد پیامک‌شده و رمز جدید (دست‌کم ۸ کاراکتر) را وارد کنید.", tone: "danger" };

  await askForCode(page);
  await sendPassword(page, "123", "new-secret");
  assert.deepEqual(page.now.notice, missing);
  await sendPassword(page, "123456", "short");

  assert.deepEqual(page.now.notice, missing);
  assert.equal(page.calls.length, 1);
  assert.equal(page.now.isPending, false);
  await page.close();
});

test("a wrong code keeps the code and the new password for another try", async () => {
  const page = await run({
    "POST /auth/password/reset": refusal(401, "UNAUTHORIZED", "ابتدا وارد شوید."),
    "POST /auth/password/reset/request": challenge,
  });

  await askForCode(page);
  await sendPassword(page, "111111", "new-secret");

  assert.deepEqual(page.now.notice, { text: "کد درست نیست یا زمان آن تمام شده است.", tone: "danger" });
  assert.equal(page.now.code, "111111");
  assert.equal(page.now.password, "new-secret");
  assert.equal(page.now.step, "code");
  assert.equal(page.now.isPending, false);
  assert.deepEqual(page.router, []);
  await page.close();
});

test("products that could not join the cart are shown first, and the visitor goes on by a press", async () => {
  const page = await run({
    "POST /auth/password/reset": { ...member, skippedCartItems: [{ reason: "out-of-stock", title: "کلاه", variantId: 7 }] },
    "POST /auth/password/reset/request": challenge,
  });

  await askForCode(page);
  await sendPassword(page, "123456", "new-secret");
  assert.deepEqual(page.now.skippedCart?.items, [{ reason: "out-of-stock", title: "کلاه", variantId: 7 }]);
  assert.deepEqual(page.router, []);
  await page.act(({ skippedCart }) => skippedCart?.proceed());

  assert.deepEqual(page.router, ["refresh", "push /profile"]);
  await page.close();
});

test("a phone number and a code from a Persian keyboard are read as Latin digits", async () => {
  const page = await run({ "POST /auth/password/reset": member, "POST /auth/password/reset/request": challenge });

  await page.act(({ setPhone }) => setPhone("۰۹۱۲۱۲۳۴۵۶۷"));
  assert.equal(page.now.phone, "09121234567");
  await page.act(({ submit }) => submit());
  await page.act(({ setCode }) => setCode("۱۲۳۴۵۶"));
  assert.equal(page.now.code, "123456");
  await sendPassword(page, "۱۲۳۴۵۶", "new-secret");

  assert.deepEqual(page.calls.map(({ body }) => body), [
    { phone: "09121234567" },
    { challengeToken: "token-3", code: "123456", password: "new-secret", phone: "09121234567" },
  ]);
  await page.close();
});

test("the phone number is fixed once its code was sent", async () => {
  const page = await run({ "POST /auth/password/reset/request": challenge });

  await askForCode(page);
  await page.act(({ setPhone }) => setPhone("09350000000"));

  assert.equal(page.now.phone, "09121234567");
  await page.close();
});

test("a new password says how long it may be, and a longer one is not sent", async () => {
  const page = await run({ "POST /auth/password/reset/request": challenge });

  assert.equal(page.now.passwordRule, "رمز عبور باید حداقل ۸ کاراکتر باشد.");
  await askForCode(page);
  await sendPassword(page, "123456", "a".repeat(129));

  assert.deepEqual(page.now.notice, { text: "رمز عبور حداکثر ۱۲۸ کاراکتر است.", tone: "danger" });
  assert.equal(page.calls.length, 1);
  assert.equal(page.now.isPending, false);
  await page.close();
});

test("a second press while the first is on its way sends nothing", async () => {
  const page = await run({ "POST /auth/password/reset/request": () => new Promise(() => {}) });

  await askForCode(page);
  await page.act(({ submit }) => submit());

  assert.equal(page.calls.length, 1);
  await page.close();
});
