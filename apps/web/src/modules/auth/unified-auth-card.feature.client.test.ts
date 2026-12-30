import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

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
  const page = await run({ "POST /auth/otp/request": refusal(429, "RATE_LIMITED", "کمی بعد دوباره تلاش کنید.") });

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

test("another code can be asked for after two minutes, not before", async () => {
  const waitFor = globalThis.setTimeout;
  const page = await run({ "POST /auth/otp/request": challenge });
  const secondsLeft = () => page.now.otp.secondsLeft;

  try {
    await askForCode(page);
    await page.act(({ otp }) => otp.resendCode());
    assert.equal(secondsLeft(), 120);
    assert.equal(page.calls.length, 1);

    // From here a second of the countdown passes at once; the clock runs again from the next change of the state.
    globalThis.setTimeout = ((run: () => void, delay?: number) => waitFor(run, delay === 1_000 ? 0 : delay)) as typeof setTimeout;
    await page.act(({ otp }) => otp.editPhone());
    await page.act(({ otp }) => otp.requestCode());
    for (let turn = 0; turn < 200 && secondsLeft() > 0; turn += 1) await page.act(() => {});
    assert.equal(secondsLeft(), 0);
    globalThis.setTimeout = waitFor;
    await page.act(({ otp }) => otp.resendCode());

    assert.equal(page.calls.length, 3);
    assert.equal(secondsLeft(), 120);
    assert.equal(page.now.otp.step, "code");
  } finally {
    globalThis.setTimeout = waitFor;
  }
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
