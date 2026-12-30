import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import { tooManyCodeTries } from "@/modules/auth/features";

import { useIdentityCode } from "./_identity-code.feature.client";
import { useAccountPhoneChange } from "./phone-change.feature.client";

const sent = { expiresAt: "2026-12-30T08:02:00.000Z" };

async function run({ answers = {}, hasPassword }: { answers?: Record<string, unknown>; hasPassword: boolean }) {
  const changed: string[] = [];
  const page = await runFeature(() => {
    const identity = useIdentityCode();

    return {
      change: useAccountPhoneChange({ currentPhone: "+989120000000", hasPassword, identity, onChanged: (phone) => void changed.push(phone) }),
      identity,
    };
  }, { answers });

  return { changed, page };
}
const requests = (calls: Array<{ body: unknown; path: string }>) => calls.map(({ body, path }) => [path, body]);

test("a member with a password proves it with that, and the complete code to the new number sends itself", async () => {
  const { changed, page } = await run({
    answers: { "POST /auth/phone/change": { phone: "+989121111111" }, "POST /auth/phone/change/request": sent },
    hasPassword: true,
  });

  await page.act(({ change }) => {
    change.setPhone("09121111111");
    change.setPassword("old password");
  });
  await page.act(({ change }) => change.submit());
  assert.equal(page.now.change.step, "confirm");
  assert.equal(page.now.change.confirmSecondsLeft, 60);
  await page.act(({ change }) => change.typeConfirmCode("12345"));
  assert.equal(page.calls.length, 1);
  await page.act(({ change }) => change.typeConfirmCode("123456"));

  assert.deepEqual(requests(page.calls), [
    ["/auth/phone/change/request", { phone: "09121111111", proof: { kind: "password", password: "old password" } }],
    ["/auth/phone/change", { code: "123456", phone: "09121111111" }],
  ]);
  assert.deepEqual(changed, ["+989121111111"]);
  assert.equal(page.now.change.isPending, false);
  await page.close();
});

test("a wrong number or a missing password costs no request", async () => {
  const { page } = await run({ hasPassword: true });

  await page.act(({ change }) => change.setPhone("09120000000"));
  await page.act(({ change }) => change.submit());

  assert.deepEqual(page.calls, []);
  assert.deepEqual(page.now.change.errors, {
    phone: "این همان شماره فعلی شماست. شماره تازه را وارد کنید.",
    proof: "رمز فعلی را وارد کنید.",
  });
  await page.close();
});

test("a member without a password proves it with a code to the current number", async () => {
  const { page } = await run({
    answers: { "POST /auth/identity/code": sent, "POST /auth/phone/change/request": sent },
    hasPassword: false,
  });

  await page.act(({ change }) => change.setPhone("09121111111"));
  await page.act(({ change }) => change.submit());
  assert.equal(page.now.change.step, "identity");
  assert.equal(page.now.identity.secondsLeft, 60);
  await page.act(({ change }) => change.typeIdentityCode("654321"));

  assert.equal(page.now.change.step, "confirm");
  // The code is used up.
  assert.equal(page.now.change.identityCode, "");
  assert.deepEqual(requests(page.calls), [
    ["/auth/identity/code", {}],
    ["/auth/phone/change/request", { phone: "09121111111", proof: { code: "654321", kind: "code" } }],
  ]);
  await page.close();
});

test("a number that belongs to somebody else leads back to the number and asks for no second code", async () => {
  let isTaken = true;
  const { page } = await run({
    answers: {
      "POST /auth/identity/code": sent,
      "POST /auth/phone/change/request": () => (isTaken ? refusal(409, "PHONE_IN_USE", "این شماره برای حساب دیگری است.") : sent),
    },
    hasPassword: false,
  });

  await page.act(({ change }) => change.setPhone("09121111111"));
  await page.act(({ change }) => change.submit());
  await page.act(({ change }) => change.typeIdentityCode("654321"));
  assert.equal(page.now.change.step, "details");
  assert.deepEqual(page.now.change.errors, { phone: "این شماره برای حساب دیگری است." });
  assert.equal(page.now.change.identityCode, "654321");
  isTaken = false;
  await page.act(({ change }) => change.setPhone("09122222222"));
  await page.act(({ change }) => change.submit());

  assert.equal(page.now.change.step, "confirm");
  assert.deepEqual(requests(page.calls).slice(1), [
    ["/auth/phone/change/request", { phone: "09121111111", proof: { code: "654321", kind: "code" } }],
    ["/auth/phone/change/request", { phone: "09122222222", proof: { code: "654321", kind: "code" } }],
  ]);
  await page.close();
});

test("a wrong code to the new number empties the field and keeps the step", async () => {
  const { changed, page } = await run({
    answers: { "POST /auth/phone/change": refusal(400, "WRONG_CODE", "کد درست نیست."), "POST /auth/phone/change/request": sent },
    hasPassword: true,
  });

  await page.act(({ change }) => {
    change.setPhone("09121111111");
    change.setPassword("old password");
  });
  await page.act(({ change }) => change.submit());
  await page.act(({ change }) => change.typeConfirmCode("123456"));

  assert.equal(page.now.change.step, "confirm");
  assert.equal(page.now.change.confirmCode, "");
  assert.deepEqual(page.now.change.errors, { code: "کد درست نیست." });
  assert.deepEqual(changed, []);
  await page.act(({ change }) => change.submit());

  assert.deepEqual(page.now.change.errors, { code: "کد پیامک‌شده را کامل وارد کنید." });
  assert.equal(page.calls.length, 2);
  await page.close();
});

test("a second press while the first is on its way sends nothing", async () => {
  let answer = (_value: unknown) => {};
  const { page } = await run({ answers: { "POST /auth/phone/change/request": () => new Promise((resolve) => (answer = resolve)) }, hasPassword: true });

  await page.act(({ change }) => {
    change.setPhone("09121111111");
    change.setPassword("old password");
  });
  await page.act(({ change }) => {
    void change.submit();
    void change.submit();
  });
  assert.equal(page.now.change.isPending, true);
  assert.equal(page.calls.length, 1);
  await page.act(() => answer(sent));

  assert.equal(page.now.change.isPending, false);
  await page.close();
});

test("a member who forgot the password changes to the code, and a refused code request is told", async () => {
  const { page } = await run({ answers: { "POST /auth/identity/code": refusal(429, "RATE_LIMITED", "Too many requests.") }, hasPassword: true });

  await page.act(({ change }) => {
    change.setPhone("09121111111");
    change.setPassword("a guess");
  });
  await page.act(({ change }) => change.switchToCodeProof());
  assert.equal(page.now.change.password, "");
  assert.equal(page.now.change.proofKind, "code");
  await page.act(({ change }) => change.submit());

  assert.equal(page.now.change.step, "details");
  assert.deepEqual(page.now.change.errors, {
    form: "به‌تازگی کد فرستاده‌ایم یا تعداد کدها زیاد شده است. چند دقیقه صبر کنید و دوباره تلاش کنید.",
  });
  await page.close();
});

test("another code to the new number needs a new proof, unless the password is still in hand", async () => {
  const answers = { "POST /auth/identity/code": sent, "POST /auth/phone/change/request": sent };
  const { page } = await run({ answers, hasPassword: true });

  await page.act(({ change }) => {
    change.setPhone("09121111111");
    change.setPassword("old password");
  });
  await page.act(({ change }) => change.submit());
  await page.act(({ change }) => change.resendConfirmCode());
  assert.deepEqual(page.calls.map(({ path }) => path), ["/auth/phone/change/request", "/auth/phone/change/request"]);
  await page.act(({ change }) => change.editPhone());
  assert.equal(page.now.change.step, "details");
  await page.close();

  const { page: codes } = await run({ answers, hasPassword: false });

  await codes.act(({ change }) => change.setPhone("09121111111"));
  await codes.act(({ change }) => change.submit());
  await codes.act(({ change }) => change.typeIdentityCode("654321"));
  await codes.act(({ change }) => change.resendConfirmCode());

  assert.equal(codes.now.change.step, "identity");
  assert.deepEqual(codes.calls.map(({ path }) => path), ["/auth/identity/code", "/auth/phone/change/request", "/auth/identity/code"]);
  await codes.close();
});

test("a number and codes from a Persian keyboard are read as Latin digits, and a complete code still sends itself", async () => {
  const { changed, page } = await run({
    answers: { "POST /auth/identity/code": sent, "POST /auth/phone/change": { phone: "+989121111111" }, "POST /auth/phone/change/request": sent },
    hasPassword: false,
  });

  await page.act(({ change }) => change.setPhone("۰۹۱۲۱۱۱۱۱۱۱"));
  assert.equal(page.now.change.phone, "09121111111");
  await page.act(({ change }) => change.submit());
  await page.act(({ change }) => change.typeIdentityCode("۶۵۴۳۲۱"));
  await page.act(({ change }) => change.typeConfirmCode("۱۲۳"));
  assert.equal(page.now.change.confirmCode, "123");
  await page.act(({ change }) => change.typeConfirmCode("۱۲۳۴۵۶"));

  assert.deepEqual(requests(page.calls), [
    ["/auth/identity/code", {}],
    ["/auth/phone/change/request", { phone: "09121111111", proof: { code: "654321", kind: "code" } }],
    ["/auth/phone/change", { code: "123456", phone: "09121111111" }],
  ]);
  assert.deepEqual(changed, ["+989121111111"]);
  await page.close();
});

test("a password that no account can have is wrong without a request", async () => {
  const { page } = await run({ hasPassword: true });

  await page.act(({ change }) => {
    change.setPhone("09121111111");
    change.setPassword("1234567");
  });
  await page.act(({ change }) => change.submit());

  assert.deepEqual(page.now.change.errors, { proof: "رمز فعلی درست نیست." });
  assert.deepEqual(page.calls, []);
  await page.close();
});

test("too many wrong codes to the new number say that the code is used up, also after a password", async () => {
  const { page } = await run({
    answers: { "POST /auth/phone/change": refusal(429, "RATE_LIMITED", "Too many requests."), "POST /auth/phone/change/request": sent },
    hasPassword: true,
  });

  await page.act(({ change }) => {
    change.setPhone("09121111111");
    change.setPassword("current password");
  });
  await page.act(({ change }) => change.submit());
  await page.act(({ change }) => change.typeConfirmCode("111111"));

  assert.equal(page.now.change.step, "confirm");
  assert.equal(page.now.change.errors.form, tooManyCodeTries);
  await page.close();
});
