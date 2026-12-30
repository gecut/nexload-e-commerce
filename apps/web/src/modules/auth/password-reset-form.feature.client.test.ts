import assert from "node:assert/strict";
import test from "node:test";

import { keptPage, refusal, runFeature } from "@test/run-feature";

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

test("a short code or password is not sent, and each says what is missing", async () => {
  const page = await run({ "POST /auth/password/reset/request": challenge });

  await askForCode(page);
  await sendPassword(page, "123", "new-secret");
  assert.equal(page.now.codeError, "کد پیامک‌شده را کامل وارد کنید.");
  assert.equal(page.now.notice, null);
  await sendPassword(page, "123456", "short");
  assert.equal(page.now.codeError, null);
  assert.deepEqual(page.now.notice, { text: "رمز عبور باید حداقل ۸ کاراکتر باشد.", tone: "danger" });
  await sendPassword(page, "123", "short");

  assert.equal(page.now.codeError, "کد پیامک‌شده را کامل وارد کنید.");
  assert.deepEqual(page.now.notice, { text: "رمز عبور باید حداقل ۸ کاراکتر باشد.", tone: "danger" });
  assert.equal(page.calls.length, 1);
  assert.equal(page.now.isPending, false);
  await page.close();
});

test("a wrong code says so at the code, and keeps the code and the new password for another try", async () => {
  const page = await run({
    "POST /auth/password/reset": refusal(401, "UNAUTHORIZED", "ابتدا وارد شوید."),
    "POST /auth/password/reset/request": challenge,
  });

  await askForCode(page);
  await sendPassword(page, "111111", "new-secret");

  assert.equal(page.now.codeError, "کد درست نیست یا زمان آن تمام شده است.");
  assert.equal(page.now.notice, null);
  assert.equal(page.now.code, "111111");
  assert.equal(page.now.password, "new-secret");
  assert.equal(page.now.step, "code");
  assert.equal(page.now.isPending, false);
  assert.deepEqual(page.router, []);
  await page.close();
});

test("a code that was tried too often says at the code that a new one is needed", async () => {
  const page = await run({
    "POST /auth/password/reset": refusal(429, "RATE_LIMITED", "تعداد درخواست‌ها بیش از حد مجاز است."),
    "POST /auth/password/reset/request": challenge,
  });

  await askForCode(page);
  await sendPassword(page, "111111", "new-secret");

  assert.match(page.now.codeError ?? "", /کد تازه/);
  assert.equal(page.now.notice, null);
  await page.close();
});

test("a new password that could not be saved for another reason says so beside the form", async () => {
  const page = await run({
    "POST /auth/password/reset": refusal(503, "SERVICE_UNAVAILABLE", "فروشگاه پاسخ نمی‌دهد."),
    "POST /auth/password/reset/request": challenge,
  });

  await askForCode(page);
  await sendPassword(page, "123456", "new-secret");

  assert.equal(page.now.codeError, null);
  assert.equal(page.now.notice?.tone, "danger");
  assert.equal(page.now.isPending, false);
  await page.close();
});

/** Runs a test with a clock that it moves by itself. */
async function withClock(run: (passSeconds: (page: Page, seconds: number) => Promise<void>) => Promise<void>) {
  const readClock = Date.now;
  let now = 1_000_000;

  Date.now = () => now;
  try {
    await run(async (page, seconds) => {
      now += seconds * 1_000;
      await page.act(() => document.dispatchEvent(new Event("visibilitychange")));
    });
  } finally {
    Date.now = readClock;
  }
}

/** Gives a new token for every code: token-1, token-2. */
function countedCodes() {
  let sent = 0;

  return () => ({ ...challenge, challengeToken: `token-${(sent += 1)}` });
}

test("another code can be asked for after a minute, and only its token is used from then on", async () => {
  await withClock(async (passSeconds) => {
    const page = await run({ "POST /auth/password/reset": member, "POST /auth/password/reset/request": countedCodes() });

    await askForCode(page);
    assert.equal(page.now.secondsLeft, 60);
    await page.act(({ setCode }) => setCode("111111"));
    await page.act(({ resendCode }) => resendCode());
    assert.equal(page.calls.length, 1);
    await passSeconds(page, 60);
    assert.equal(page.now.secondsLeft, 0);
    await page.act(({ resendCode }) => resendCode());

    assert.equal(page.calls.length, 2);
    assert.equal(page.now.code, "");
    assert.equal(page.now.secondsLeft, 60);
    assert.deepEqual(page.now.notice, { text: "کد تأیید ارسال شد. کد ۶ رقمی و رمز جدید را وارد کنید.", tone: "info" });
    await sendPassword(page, "123456", "new-secret");
    assert.deepEqual(page.calls.at(-1)?.body, { challengeToken: "token-2", code: "123456", password: "new-secret", phone: "09121234567" });
    await page.close();
  });
});

test("another code that could not be sent says why at the code, and the first code still counts", async () => {
  await withClock(async (passSeconds) => {
    let isDown = false;
    const page = await run({
      "POST /auth/password/reset": member,
      "POST /auth/password/reset/request": () => (isDown ? refusal(503, "SMS_DELIVERY_FAILED", "ارسال پیامک ممکن نشد.") : challenge),
    });

    await askForCode(page);
    await passSeconds(page, 60);
    isDown = true;
    await page.act(({ resendCode }) => resendCode());
    assert.equal(page.now.codeError, "ارسال پیامک ممکن نشد.");
    assert.equal(page.now.notice, null);
    assert.equal(page.now.secondsLeft, 0);
    assert.equal(page.now.step, "code");
    await sendPassword(page, "123456", "new-secret");

    assert.deepEqual(page.calls.at(-1)?.body, { challengeToken: "token-3", code: "123456", password: "new-secret", phone: "09121234567" });
    await page.close();
  });
});

test("too many codes say how to go on", async () => {
  const page = await run({ "POST /auth/password/reset/request": refusal(429, "RATE_LIMITED", "تعداد درخواست‌ها بیش از حد مجاز است.") });

  await askForCode(page);

  assert.deepEqual(page.now.notice, {
    text: "به‌تازگی کد فرستاده‌ایم یا تعداد کدها زیاد شده است. چند دقیقه صبر کنید و دوباره تلاش کنید.",
    tone: "danger",
  });
  assert.equal(page.now.step, "phone");
  await page.close();
});

test("a wrong number can be corrected, and the code of the wrong one never counts for the right one", async () => {
  await withClock(async () => {
    const page = await run({ "POST /auth/password/reset": member, "POST /auth/password/reset/request": countedCodes() });

    await askForCode(page);
    await sendPassword(page, "123", "new-secret");
    await page.act(({ editPhone }) => editPhone());
    assert.equal(page.now.step, "phone");
    assert.equal(page.now.phone, "09121234567");
    assert.equal(page.now.code, "");
    assert.equal(page.now.password, "");
    assert.equal(page.now.codeError, null);
    assert.equal(page.now.notice, null);
    await page.act(({ setPhone }) => setPhone("09350000000"));
    await page.act(({ submit }) => submit());
    assert.equal(page.now.secondsLeft, 60);
    await sendPassword(page, "123456", "new-secret");

    assert.deepEqual(page.calls.map(({ body }) => body), [
      { phone: "09121234567" },
      { phone: "09350000000" },
      { challengeToken: "token-2", code: "123456", password: "new-secret", phone: "09350000000" },
    ]);
    await page.close();
  });
});

test("the same number goes back to the code it already got, and the wait goes on", async () => {
  await withClock(async (passSeconds) => {
    const page = await run({ "POST /auth/password/reset": member, "POST /auth/password/reset/request": countedCodes() });

    await askForCode(page);
    await page.act(({ editPhone }) => editPhone());
    await passSeconds(page, 20);
    await page.act(({ submit }) => submit());

    // The shop would refuse a second code within the minute, and the first one is still good.
    assert.equal(page.calls.length, 1);
    assert.equal(page.now.step, "code");
    assert.equal(page.now.secondsLeft, 40);
    await sendPassword(page, "123456", "new-secret");
    assert.deepEqual(page.calls.at(-1)?.body, { challengeToken: "token-1", code: "123456", password: "new-secret", phone: "09121234567" });
    await page.close();
  });
});

test("the number stays while its code is on the way, so a late answer meets the number it was sent to", async () => {
  let give: (answer: unknown) => void = () => {};
  const answer = new Promise((resolve) => {
    give = resolve;
  });
  const page = await run({ "POST /auth/password/reset": member, "POST /auth/password/reset/request": () => answer });

  await askForCode(page);
  await page.act(({ editPhone, setPhone }) => {
    editPhone();
    setPhone("09350000000");
  });
  await page.act(() => give(challenge));

  assert.equal(page.now.step, "code");
  assert.equal(page.now.phone, "09121234567");
  await page.close();
});

test("the number cannot be changed while the new password is saved", async () => {
  const page = await run({ "POST /auth/password/reset": () => new Promise(() => {}), "POST /auth/password/reset/request": challenge });

  await askForCode(page);
  await sendPassword(page, "123456", "new-secret");
  await page.act(({ editPhone }) => editPhone());

  assert.equal(page.now.step, "code");
  assert.equal(page.now.code, "123456");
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

test("a visitor who comes back after the new password was saved finds an empty form that works", async () => {
  const { hide, Kept, show } = keptPage();
  const page = await runFeature(() => usePasswordResetForm(), {
    answers: { "POST /auth/password/reset": member, "POST /auth/password/reset/request": challenge },
    within: Kept,
  });

  await askForCode(page);
  await sendPassword(page, "123456", "new-secret");
  assert.equal(page.now.isPending, true);
  await page.act(hide);
  await page.act(show);

  assert.equal(page.now.isPending, false);
  assert.equal(page.now.step, "phone");
  assert.equal(page.now.phone, "09121234567");
  assert.equal(page.now.code, "");
  assert.equal(page.now.password, "");
  assert.equal(page.now.notice, null);
  await page.close();
});
