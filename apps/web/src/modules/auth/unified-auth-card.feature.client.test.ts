import assert from "node:assert/strict";
import test from "node:test";

import { keptPage, refusal, runFeature } from "@test/run-feature";

import { signedInEvent } from "@/shared/lib";

import { useUnifiedAuthCard } from "./unified-auth-card.feature.client";

const challenge = { challengeToken: "token-1", expiresAt: "2026-12-30T10:00:00.000Z" };
const member = { isNewCustomer: false, requiresProfileCompletion: false, userId: 5 };
const wrongCode = refusal(401, "UNAUTHORIZED", "ابتدا وارد شوید.");

const run = (answers: Record<string, unknown> = {}, url = "http://localhost:3000/auth") =>
  runFeature(() => useUnifiedAuthCard(), { answers, url });

type Page = Awaited<ReturnType<typeof run>>;

/** Puts the event of a sign-in between the uses of the router, so a test sees their order. */
function recordSignIn(page: Page) {
  window.addEventListener(signedInEvent, () => void page.router.push("signed in"));
}

async function askForCode(page: Page, phone = "09121234567") {
  await page.act(({ otp }) => otp.setPhone(phone));
  await page.act(({ otp }) => otp.requestCode());
}

test("the last digit of the code signs in, reads the page again and then goes to the return address", async () => {
  const page = await run(
    { "POST /auth/otp/request": challenge, "POST /auth/otp/verify": member },
    "http://localhost:3000/auth?return=%2Fcart",
  );

  recordSignIn(page);
  assert.equal(page.now.mode, "otp");
  await askForCode(page);
  assert.equal(page.now.otp.step, "code");
  assert.equal(page.now.otp.isPending, false);
  await page.act(({ otp }) => otp.changeCode("12345"));
  assert.equal(page.calls.length, 1);
  await page.act(({ otp }) => otp.changeCode("123456"));

  assert.deepEqual(page.calls, [
    { body: { phone: "09121234567" }, method: "POST", path: "/auth/otp/request" },
    { body: { challengeToken: "token-1", code: "123456", phone: "09121234567" }, method: "POST", path: "/auth/otp/verify" },
  ]);
  // The refresh comes first: the router may still keep the answer for a guest.
  assert.deepEqual(page.router, ["signed in", "refresh", "push /cart"]);
  // The next page is on its way, so nothing may be pressed again.
  assert.equal(page.now.otp.isPending, true);
  await page.close();
});

test("without a return address a member goes to the profile", async () => {
  const page = await run({ "POST /auth/otp/request": challenge, "POST /auth/otp/verify": member });

  await askForCode(page);
  await page.act(({ otp }) => otp.changeCode("123456"));

  assert.deepEqual(page.router, ["refresh", "push /profile"]);
  await page.close();
});

test("a return address of another site is left out", async () => {
  const page = await run(
    { "POST /auth/otp/request": challenge, "POST /auth/otp/verify": member },
    "http://localhost:3000/auth?return=%2F%2Fevil.test",
  );

  await askForCode(page);
  await page.act(({ otp }) => otp.changeCode("123456"));

  assert.deepEqual(page.router, ["refresh", "push /profile"]);
  assert.equal(page.now.passwordSignIn.resetHref, "/auth/reset-password");
  await page.close();
});

test("a new customer is asked for the name first and keeps the return address", async () => {
  const page = await run(
    { "POST /auth/otp/request": challenge, "POST /auth/otp/verify": { ...member, isNewCustomer: true } },
    "http://localhost:3000/auth?return=%2Fcart",
  );

  await askForCode(page);
  await page.act(({ otp }) => otp.changeCode("123456"));

  assert.deepEqual(page.router, ["refresh", "push /auth/complete-profile?return=%2Fcart"]);
  await page.close();
});

test("an incomplete phone number says what is missing and sends nothing", async () => {
  const page = await run();

  await askForCode(page, "0912");

  assert.deepEqual(page.calls, []);
  assert.equal(page.now.otp.notice?.tone, "danger");
  assert.ok(page.now.otp.notice.text.length > 0);
  assert.equal(page.now.otp.step, "phone");
  await page.close();
});

test("a code that could not be sent keeps the phone number and says why", async () => {
  const page = await run({ "POST /auth/otp/request": refusal(503, "SMS_DELIVERY_FAILED", "کمی بعد دوباره تلاش کنید.") });

  await askForCode(page);

  assert.deepEqual(page.now.otp.notice, { text: "کمی بعد دوباره تلاش کنید.", tone: "danger" });
  assert.equal(page.now.otp.step, "phone");
  assert.equal(page.now.otp.phone, "09121234567");
  assert.equal(page.now.otp.isPending, false);
  await page.close();
});

test("a wrong code stays in the field, says so, and can be sent again with the button", async () => {
  let isWrong = true;
  const page = await run({
    "POST /auth/otp/request": challenge,
    "POST /auth/otp/verify": () => (isWrong ? wrongCode : member),
  });

  await askForCode(page);
  await page.act(({ otp }) => otp.changeCode("111111"));
  assert.deepEqual(page.now.otp.notice, { text: "کد درست نیست یا زمان آن تمام شده است.", tone: "danger" });
  assert.equal(page.now.otp.code, "111111");
  assert.equal(page.now.otp.isPending, false);
  assert.deepEqual(page.router, []);
  isWrong = false;
  await page.act(({ otp }) => otp.verify());

  assert.equal(page.calls.length, 3);
  assert.deepEqual(page.router, ["refresh", "push /profile"]);
  await page.close();
});

test("the button asks for the whole code when digits are missing", async () => {
  const page = await run({ "POST /auth/otp/request": challenge });

  await askForCode(page);
  await page.act(({ otp }) => otp.changeCode("123"));
  await page.act(({ otp }) => otp.verify());

  assert.deepEqual(page.now.otp.notice, { text: "کد پیامک‌شده را کامل وارد کنید.", tone: "danger" });
  assert.equal(page.calls.length, 1);
  await page.close();
});

test("a second press while the code is checked sends nothing", async () => {
  const page = await run({ "POST /auth/otp/request": challenge, "POST /auth/otp/verify": () => new Promise(() => {}) });

  await askForCode(page);
  await page.act(({ otp }) => otp.changeCode("123456"));
  assert.equal(page.now.otp.isPending, true);
  await page.act(({ otp }) => otp.verify());
  await page.act(({ otp }) => otp.changeCode("654321"));

  assert.equal(page.calls.length, 2);
  await page.close();
});

test("changing the phone number goes one step back, keeps the number and drops the code", async () => {
  const page = await run({ "POST /auth/otp/request": challenge });

  await askForCode(page);
  await page.act(({ otp }) => otp.changeCode("123"));
  await page.act(({ otp }) => otp.verify());
  await page.act(({ otp }) => otp.editPhone());

  assert.equal(page.now.otp.step, "phone");
  assert.equal(page.now.otp.phone, "09121234567");
  assert.equal(page.now.otp.code, "");
  assert.equal(page.now.otp.notice, null);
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

test("another code can be asked for after a minute by the clock, not before", async () => {
  await withClock(async (passSeconds) => {
    const page = await run({ "POST /auth/otp/request": challenge });

    await askForCode(page);
    assert.equal(page.now.otp.secondsLeft, 60);
    await passSeconds(page, 59);
    assert.equal(page.now.otp.secondsLeft, 1);
    await page.act(({ otp }) => otp.resendCode());
    assert.equal(page.calls.length, 1);
    await passSeconds(page, 1);
    assert.equal(page.now.otp.secondsLeft, 0);
    await page.act(({ otp }) => otp.changeCode("123"));
    await page.act(({ otp }) => otp.resendCode());

    assert.equal(page.calls.length, 2);
    assert.equal(page.now.otp.secondsLeft, 60);
    assert.equal(page.now.otp.code, "");
    assert.equal(page.now.otp.step, "code");
    await page.close();
  });
});

test("the same number goes back to the code it already got, and the wait goes on", async () => {
  await withClock(async (passSeconds) => {
    const page = await run({ "POST /auth/otp/request": challenge, "POST /auth/otp/verify": member });

    await askForCode(page);
    await page.act(({ otp }) => otp.editPhone());
    await passSeconds(page, 20);
    await page.act(({ otp }) => otp.requestCode());

    // The shop would refuse a second code within the minute, and the first one is still good.
    assert.equal(page.calls.length, 1);
    assert.equal(page.now.otp.step, "code");
    assert.equal(page.now.otp.secondsLeft, 40);
    await page.act(({ otp }) => otp.changeCode("123456"));
    assert.deepEqual(page.calls.at(-1)?.body, { challengeToken: "token-1", code: "123456", phone: "09121234567" });
    await page.close();
  });
});

test("the same number gets another code once the minute is over", async () => {
  await withClock(async (passSeconds) => {
    const page = await run({ "POST /auth/otp/request": challenge });

    await askForCode(page);
    await page.act(({ otp }) => otp.editPhone());
    await passSeconds(page, 60);
    await page.act(({ otp }) => otp.requestCode());

    assert.equal(page.calls.length, 2);
    assert.equal(page.now.otp.secondsLeft, 60);
    await page.close();
  });
});

test("another number gets its own code and its own minute at once", async () => {
  await withClock(async (passSeconds) => {
    let sent = 0;
    const page = await run({
      "POST /auth/otp/request": () => ({ ...challenge, challengeToken: `token-${(sent += 1)}` }),
      "POST /auth/otp/verify": member,
    });

    await askForCode(page);
    await page.act(({ otp }) => otp.editPhone());
    await passSeconds(page, 20);
    await askForCode(page, "09350000000");
    assert.equal(page.now.otp.secondsLeft, 60);
    await page.act(({ otp }) => otp.changeCode("123456"));

    assert.deepEqual(page.calls.map(({ body }) => body), [
      { phone: "09121234567" },
      { phone: "09350000000" },
      { challengeToken: "token-2", code: "123456", phone: "09350000000" },
    ]);
    await page.close();
  });
});

test("a visitor who comes back to the first number uses its own code", async () => {
  await withClock(async (passSeconds) => {
    let sent = 0;
    const page = await run({
      "POST /auth/otp/request": () => ({ ...challenge, challengeToken: `token-${(sent += 1)}` }),
      "POST /auth/otp/verify": member,
    });

    await askForCode(page);
    await page.act(({ otp }) => otp.editPhone());
    await passSeconds(page, 20);
    await askForCode(page, "09350000000");
    await page.act(({ otp }) => otp.editPhone());
    await askForCode(page);
    assert.equal(page.now.otp.secondsLeft, 40);
    await page.act(({ otp }) => otp.changeCode("123456"));

    assert.equal(page.calls.length, 3);
    assert.deepEqual(page.calls.at(-1)?.body, { challengeToken: "token-1", code: "123456", phone: "09121234567" });
    await page.close();
  });
});

test("another code that could not be sent says why, and can be asked for again at once", async () => {
  await withClock(async (passSeconds) => {
    let isDown = false;
    const page = await run({
      "POST /auth/otp/request": () => (isDown ? refusal(503, "SMS_DELIVERY_FAILED", "ارسال پیامک ممکن نشد.") : challenge),
    });

    await askForCode(page);
    await passSeconds(page, 60);
    isDown = true;
    await page.act(({ otp }) => otp.resendCode());
    assert.deepEqual(page.now.otp.notice, { text: "ارسال پیامک ممکن نشد.", tone: "danger" });
    assert.equal(page.now.otp.step, "code");
    assert.equal(page.now.otp.secondsLeft, 0);
    isDown = false;
    await page.act(({ otp }) => otp.resendCode());

    assert.equal(page.calls.length, 3);
    assert.equal(page.now.otp.notice, null);
    assert.equal(page.now.otp.secondsLeft, 60);
    await page.close();
  });
});

test("too many codes say how to go on", async () => {
  const page = await run({ "POST /auth/otp/request": refusal(429, "RATE_LIMITED", "تعداد درخواست‌ها بیش از حد مجاز است.") });

  await askForCode(page);

  assert.deepEqual(page.now.otp.notice, {
    text: "به‌تازگی کد فرستاده‌ایم یا تعداد کدها زیاد شده است. چند دقیقه صبر کنید و دوباره تلاش کنید.",
    tone: "danger",
  });
  await page.close();
});

/** An answer of the shop that comes when the test wants it. */
function lateAnswer() {
  let give: (answer: unknown) => void = () => {};
  const answer = new Promise((resolve) => {
    give = resolve;
  });

  return { answer: () => answer, give: (value: unknown) => give(value) };
}

test("the phone number stays while its code is on the way", async () => {
  const late = lateAnswer();
  const page = await run({ "POST /auth/otp/request": late.answer });

  await askForCode(page);
  await page.act(({ otp }) => otp.setPhone("09350000000"));
  await page.act(() => late.give(challenge));

  assert.equal(page.now.otp.step, "code");
  assert.equal(page.now.otp.phone, "09121234567");
  await page.close();
});

test("the phone number cannot be changed while its code is checked", async () => {
  const late = lateAnswer();
  const page = await run({ "POST /auth/otp/request": challenge, "POST /auth/otp/verify": late.answer });

  await askForCode(page);
  await page.act(({ otp }) => otp.changeCode("123456"));
  await page.act(({ otp }) => otp.editPhone());
  assert.equal(page.now.otp.step, "code");
  assert.equal(page.now.otp.code, "123456");
  await page.act(() => late.give(wrongCode));
  assert.equal(page.now.otp.notice?.text, "کد درست نیست یا زمان آن تمام شده است.");
  await page.act(({ otp }) => otp.editPhone());

  assert.equal(page.now.otp.step, "phone");
  await page.close();
});

test("the way to sign in stays while a code or a password is on its way", async () => {
  const lateCode = lateAnswer();
  const latePassword = lateAnswer();
  const page = await run({ "POST /auth/otp/request": lateCode.answer, "POST /auth/password/login": latePassword.answer });

  assert.equal(page.now.canSwitch, true);
  await askForCode(page);
  assert.equal(page.now.canSwitch, false);
  await page.act(({ switchTo }) => switchTo("password"));
  assert.equal(page.now.mode, "otp");
  await page.act(() => lateCode.give(refusal(503, "SMS_DELIVERY_FAILED", "ارسال پیامک ممکن نشد.")));
  assert.equal(page.now.otp.notice?.text, "ارسال پیامک ممکن نشد.");
  assert.equal(page.now.canSwitch, true);
  await page.act(({ switchTo }) => switchTo("password"));
  assert.equal(page.now.mode, "password");
  await page.act(({ passwordSignIn }) => {
    passwordSignIn.setPhone("09121234567");
    passwordSignIn.setPassword("secret-word");
  });
  await page.act(({ passwordSignIn }) => passwordSignIn.signIn());
  assert.equal(page.now.canSwitch, false);
  await page.act(({ switchTo }) => switchTo("otp"));
  assert.equal(page.now.mode, "password");
  await page.act(() => latePassword.give(wrongCode));

  assert.equal(page.now.passwordSignIn.notice?.text, "شماره موبایل یا رمز عبور درست نیست.");
  assert.equal(page.now.canSwitch, true);
  await page.close();
});

test("a member with a password signs in with it and goes to the return address", async () => {
  const page = await run(
    { "POST /auth/password/login": member },
    "http://localhost:3000/auth?tab=password&return=%2Fshop%3Fpage%3D2",
  );

  recordSignIn(page);
  assert.equal(page.now.mode, "password");
  assert.equal(page.now.passwordSignIn.resetHref, "/auth/reset-password?return=%2Fshop%3Fpage%3D2");
  await page.act(({ passwordSignIn }) => {
    passwordSignIn.setPhone("09121234567");
    passwordSignIn.setPassword("secret-word");
  });
  await page.act(({ passwordSignIn }) => passwordSignIn.signIn());

  assert.deepEqual(page.calls, [
    { body: { password: "secret-word", phone: "09121234567" }, method: "POST", path: "/auth/password/login" },
  ]);
  assert.deepEqual(page.router, ["signed in", "refresh", "push /shop?page=2"]);
  assert.equal(page.now.passwordSignIn.isPending, true);
  await page.close();
});

test("a wrong password names both fields, keeps them and allows another try", async () => {
  const page = await run({ "POST /auth/password/login": wrongCode });

  await page.act(({ passwordSignIn }) => {
    passwordSignIn.setPhone("09121234567");
    passwordSignIn.setPassword("wrong-word");
  });
  await page.act(({ passwordSignIn }) => passwordSignIn.signIn());

  assert.deepEqual(page.now.passwordSignIn.notice, { text: "شماره موبایل یا رمز عبور درست نیست.", tone: "danger" });
  assert.equal(page.now.passwordSignIn.phone, "09121234567");
  assert.equal(page.now.passwordSignIn.password, "wrong-word");
  assert.equal(page.now.passwordSignIn.isPending, false);
  assert.deepEqual(page.router, []);
  await page.close();
});

test("the password form checks the phone number, then the length of the password, before it sends anything", async () => {
  const page = await run();

  await page.act(({ passwordSignIn }) => passwordSignIn.signIn());
  assert.deepEqual(page.now.passwordSignIn.notice, { text: "لطفاً شماره موبایل خود را به طور کامل وارد کنید.", tone: "danger" });
  await page.act(({ passwordSignIn }) => {
    passwordSignIn.setPhone("09121234567");
    passwordSignIn.setPassword("short");
  });
  await page.act(({ passwordSignIn }) => passwordSignIn.signIn());

  assert.deepEqual(page.now.passwordSignIn.notice, { text: "رمز عبور باید حداقل ۸ کاراکتر باشد.", tone: "danger" });
  assert.deepEqual(page.calls, []);
  await page.close();
});

test("a switch between code and password keeps what was typed and drops both messages", async () => {
  const page = await run();

  await askForCode(page, "0912");
  assert.ok(page.now.otp.notice);
  await page.act(({ switchTo }) => switchTo("password"));
  assert.equal(page.now.mode, "password");
  assert.equal(page.now.otp.notice, null);
  await page.act(({ passwordSignIn }) => passwordSignIn.signIn());
  assert.ok(page.now.passwordSignIn.notice);
  await page.act(({ switchTo }) => switchTo("otp"));

  assert.equal(page.now.mode, "otp");
  assert.equal(page.now.passwordSignIn.notice, null);
  assert.equal(page.now.otp.phone, "0912");
  await page.close();
});

test("products that could not join the cart are shown first, and the visitor goes on by a press", async () => {
  const skippedCartItems = [{ reason: "out-of-stock", title: "کلاه", variantId: 7 }];
  const page = await run(
    { "POST /auth/otp/request": challenge, "POST /auth/otp/verify": { ...member, skippedCartItems } },
    "http://localhost:3000/auth?return=%2Fcart",
  );

  recordSignIn(page);
  await askForCode(page);
  await page.act(({ otp }) => otp.changeCode("123456"));
  assert.deepEqual(page.now.skippedCart?.items, [{ reason: "out-of-stock", title: "کلاه", variantId: 7 }]);
  assert.deepEqual(page.router, []);
  await page.act(({ skippedCart }) => skippedCart?.proceed());

  assert.deepEqual(page.router, ["signed in", "refresh", "push /cart"]);
  await page.close();
});

test("a phone number and a code from a Persian keyboard are read as Latin digits, and the code still sends itself", async () => {
  const page = await run({ "POST /auth/otp/request": challenge, "POST /auth/otp/verify": member });

  await askForCode(page, "۰۹۱۲ ۱۲۳ ۴۵۶۷");
  assert.equal(page.now.otp.phone, "09121234567");
  await page.act(({ otp }) => otp.changeCode("۱۲۳"));
  assert.equal(page.now.otp.code, "123");
  await page.act(({ otp }) => otp.changeCode("۱۲۳۴۵۶"));

  assert.deepEqual(page.calls.map(({ body }) => body), [
    { phone: "09121234567" },
    { challengeToken: "token-1", code: "123456", phone: "09121234567" },
  ]);
  await page.close();
});

test("the phone number of the password form is read as Latin digits too", async () => {
  const page = await run({ "POST /auth/password/login": member });

  await page.act(({ passwordSignIn }) => {
    passwordSignIn.setPhone("+۹۸۹۱۲۱۲۳۴۵۶۷");
    passwordSignIn.setPassword("secret-word");
  });
  assert.equal(page.now.passwordSignIn.phone, "09121234567");
  await page.act(({ passwordSignIn }) => passwordSignIn.signIn());

  assert.deepEqual(page.calls[0]?.body, { password: "secret-word", phone: "09121234567" });
  await page.close();
});

test("a password that is longer than any password of the shop is not sent", async () => {
  const page = await run();

  await page.act(({ passwordSignIn }) => {
    passwordSignIn.setPhone("09121234567");
    passwordSignIn.setPassword("a".repeat(129));
  });
  await page.act(({ passwordSignIn }) => passwordSignIn.signIn());

  assert.deepEqual(page.now.passwordSignIn.notice, { text: "رمز عبور حداکثر ۱۲۸ کاراکتر است.", tone: "danger" });
  assert.deepEqual(page.calls, []);
  await page.close();
});

test("a second press while a code or a sign-in is on its way sends nothing", async () => {
  const waiting = () => new Promise(() => {});
  const page = await run({ "POST /auth/otp/request": waiting, "POST /auth/password/login": waiting });

  await askForCode(page);
  await page.act(({ otp }) => otp.requestCode());
  assert.equal(page.calls.length, 1);
  await page.act(({ passwordSignIn }) => {
    passwordSignIn.setPhone("09121234567");
    passwordSignIn.setPassword("secret-word");
  });
  await page.act(({ passwordSignIn }) => passwordSignIn.signIn());
  await page.act(({ passwordSignIn }) => passwordSignIn.signIn());

  assert.equal(page.calls.length, 2);
  await page.close();
});

test("the visitor can read before the first press that a code comes and that an account is made", async () => {
  const page = await run();

  assert.equal(page.now.otp.explanation, "کد تأیید به این شماره پیامک می‌شود. اگر حساب نداشته باشید، با همین شماره ساخته می‌شود.");
  await page.close();
});

test("the same number written without its zero, or with +98, goes on with the code it already got", async () => {
  const page = await run({ "POST /auth/otp/request": challenge });

  await askForCode(page, "9121234567");
  await page.act(({ otp }) => otp.editPhone());
  await askForCode(page, "09121234567");

  assert.equal(page.now.otp.step, "code");
  assert.equal(page.calls.length, 1);
  await page.close();
});

test("a visitor who comes back after a sign-in finds forms that work", async () => {
  const { hide, Kept, show } = keptPage();
  const page = await runFeature(() => useUnifiedAuthCard(), {
    answers: { "POST /auth/otp/request": challenge, "POST /auth/otp/verify": member, "POST /auth/password/login": member },
    url: "http://localhost:3000/auth",
    within: Kept,
  });
  const leaveAndComeBack = async () => {
    await page.act(hide);
    await page.act(show);
  };

  await askForCode(page);
  await page.act(({ otp }) => otp.changeCode("123456"));
  // Until the page is left, nothing may be pressed again.
  assert.equal(page.now.otp.isPending, true);
  await leaveAndComeBack();
  assert.equal(page.now.otp.isPending, false);
  assert.equal(page.now.otp.step, "phone");
  assert.equal(page.now.otp.code, "");
  assert.equal(page.now.otp.phone, "09121234567");

  await page.act(({ switchTo }) => switchTo("password"));
  await page.act(({ passwordSignIn }) => passwordSignIn.setPhone("09121234567"));
  await page.act(({ passwordSignIn }) => passwordSignIn.setPassword("long-password"));
  await page.act(({ passwordSignIn }) => passwordSignIn.signIn());
  assert.equal(page.now.canSwitch, false);
  await leaveAndComeBack();
  assert.equal(page.now.canSwitch, true);
  assert.equal(page.now.passwordSignIn.password, "");
  await page.close();
});

test("a visitor who looks at another page while a code is on its way finds the form still waiting", async () => {
  const { hide, Kept, show } = keptPage();
  let answer: (value: unknown) => void = () => {};
  const page = await runFeature(() => useUnifiedAuthCard(), {
    answers: { "POST /auth/otp/request": () => new Promise((resolve) => { answer = resolve; }) },
    within: Kept,
  });

  await askForCode(page);
  await page.act(hide);
  await page.act(show);
  assert.equal(page.now.otp.isPending, true);
  await page.act(() => answer(challenge));
  assert.equal(page.now.otp.step, "code");
  await page.close();
});

test("a sign-in that ends after the visitor went to another page leaves them there, and the page is told", async () => {
  const { hide, Kept, show } = keptPage();
  let give: (answer: unknown) => void = () => {};
  const page = await runFeature(() => useUnifiedAuthCard(), {
    answers: { "POST /auth/otp/request": challenge, "POST /auth/otp/verify": () => new Promise((resolve) => { give = resolve; }) },
    url: "http://localhost:3000/auth",
    within: Kept,
  });

  recordSignIn(page);
  await askForCode(page);
  await page.act(({ otp }) => otp.changeCode("123456"));
  await page.act(hide);
  await page.act(() => give(member));

  assert.deepEqual(page.router, ["signed in"]);
  // The form does not wait for a page that was left long ago.
  await page.act(show);
  assert.equal(page.now.otp.isPending, false);
  assert.equal(page.now.otp.step, "phone");
  await page.close();
});

test("products that could not join the cart wait for a visitor who went to another page", async () => {
  const { hide, Kept, show } = keptPage();
  let give: (answer: unknown) => void = () => {};
  const page = await runFeature(() => useUnifiedAuthCard(), {
    answers: { "POST /auth/otp/request": challenge, "POST /auth/otp/verify": () => new Promise((resolve) => { give = resolve; }) },
    url: "http://localhost:3000/auth",
    within: Kept,
  });

  recordSignIn(page);
  await askForCode(page);
  await page.act(({ otp }) => otp.changeCode("123456"));
  await page.act(hide);
  await page.act(() => give({ ...member, skippedCartItems: [{ reason: "out-of-stock", title: "کلاه", variantId: 7 }] }));
  assert.deepEqual(page.router, ["signed in"]);
  await page.act(show);

  assert.equal(page.now.skippedCart?.items.length, 1);
  await page.close();
});
