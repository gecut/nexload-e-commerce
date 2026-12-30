import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import { useIdentityCode } from "./_identity-code.feature.client";
import { useAccountPasswordChange } from "./password-change.feature.client";

const sent = { expiresAt: "2026-12-30T08:02:00.000Z" };

async function run({ answers = {}, hasPassword }: { answers?: Record<string, unknown>; hasPassword: boolean }) {
  const changes = { count: 0 };
  const page = await runFeature(() => {
    const identity = useIdentityCode();

    return { change: useAccountPasswordChange({ hasPassword, identity, onChanged: () => void (changes.count += 1) }), identity };
  }, { answers });

  return { changes, page };
}
const requests = (calls: Array<{ body: unknown; path: string }>) => calls.map(({ body, path }) => [path, body]);

test("a member changes the password with the old one", async () => {
  const { changes, page } = await run({ answers: { "POST /auth/password/change": { success: true } }, hasPassword: true });

  await page.act(({ change }) => {
    change.setCurrentPassword("old password");
    change.setNewPassword("new password");
  });
  await page.act(({ change }) => change.submit());

  assert.deepEqual(requests(page.calls), [
    ["/auth/password/change", { newPassword: "new password", proof: { kind: "password", password: "old password" } }],
  ]);
  assert.equal(changes.count, 1);
  assert.deepEqual(page.now.change.errors, {});
  await page.close();
});

test("a missing old password and a short new one are both told, and nothing is sent", async () => {
  const { page } = await run({ hasPassword: true });

  await page.act(({ change }) => change.setNewPassword("short"));
  await page.act(({ change }) => change.submit());

  assert.deepEqual(page.calls, []);
  assert.deepEqual(page.now.change.errors, { newPassword: "رمز تازه باید دست‌کم ۸ نویسه باشد.", proof: "رمز فعلی را وارد کنید." });
  await page.close();
});

test("a wrong old password is told, and both passwords stay in the form", async () => {
  const { changes, page } = await run({ answers: { "POST /auth/password/change": refusal(400, "WRONG_PROOF", "Wrong proof.") }, hasPassword: true });

  await page.act(({ change }) => {
    change.setCurrentPassword("a guess!");
    change.setNewPassword("new password");
  });
  await page.act(({ change }) => change.submit());

  assert.deepEqual(page.now.change.errors, { proof: "رمز فعلی درست نیست." });
  assert.deepEqual([page.now.change.currentPassword, page.now.change.newPassword], ["a guess!", "new password"]);
  assert.equal(changes.count, 0);
  assert.equal(page.now.change.isPending, false);
  await page.close();
});

test("a member without a password gets a code first and sets the first password with it", async () => {
  const { changes, page } = await run({
    answers: { "POST /auth/identity/code": sent, "POST /auth/password/change": { success: true } },
    hasPassword: false,
  });

  assert.equal(page.now.change.step, "request");
  await page.act(({ change }) => change.submit());
  assert.equal(page.now.change.step, "change");
  assert.equal(page.now.change.proofKind, "code");
  await page.act(({ change }) => {
    change.setCode("654321");
    change.setNewPassword("new password");
  });
  await page.act(({ change }) => change.submit());

  assert.deepEqual(requests(page.calls), [
    ["/auth/identity/code", {}],
    ["/auth/password/change", { newPassword: "new password", proof: { code: "654321", kind: "code" } }],
  ]);
  assert.equal(changes.count, 1);
  await page.close();
});

test("a code that was sent less than a minute ago and is unused is not sent again; a wrong one empties the field", async () => {
  const { page } = await run({
    answers: { "POST /auth/identity/code": sent, "POST /auth/password/change": refusal(400, "WRONG_PROOF", "Wrong proof.") },
    hasPassword: true,
  });

  await page.act(({ change }) => change.sendCode());
  await page.act(({ change }) => change.sendCode());
  assert.deepEqual(page.calls.map(({ path }) => path), ["/auth/identity/code"]);
  await page.act(({ change }) => {
    change.setCode("654321");
    change.setNewPassword("new password");
  });
  await page.act(({ change }) => change.submit());

  assert.deepEqual(page.now.change.errors, { proof: "کد درست نیست یا زمان آن تمام شده است." });
  assert.equal(page.now.change.code, "");
  await page.close();
});

test("a second press while the first is on its way sends nothing", async () => {
  let answer = (_value: unknown) => {};
  const { page } = await run({ answers: { "POST /auth/password/change": () => new Promise((resolve) => (answer = resolve)) }, hasPassword: true });

  await page.act(({ change }) => {
    change.setCurrentPassword("old password");
    change.setNewPassword("new password");
  });
  await page.act(({ change }) => {
    void change.submit();
    void change.submit();
  });
  assert.equal(page.now.change.isPending, true);
  await page.act(() => answer({ success: true }));

  assert.equal(page.calls.length, 1);
  assert.equal(page.now.change.isPending, false);
  await page.close();
});

test("a code from a Persian keyboard is read as Latin digits", async () => {
  const { page } = await run({
    answers: { "POST /auth/identity/code": sent, "POST /auth/password/change": { success: true } },
    hasPassword: false,
  });

  await page.act(({ change }) => change.submit());
  await page.act(({ change }) => {
    change.setCode("۶۵۴۳۲۱");
    change.setNewPassword("new password");
  });
  assert.equal(page.now.change.code, "654321");
  await page.act(({ change }) => change.submit());

  assert.deepEqual(page.calls.at(-1)?.body, { newPassword: "new password", proof: { code: "654321", kind: "code" } });
  await page.close();
});

test("an old password that no account can have is wrong without a request", async () => {
  const { page } = await run({ hasPassword: true });

  for (const guess of ["1234567", "a".repeat(129)]) {
    await page.act(({ change }) => {
      change.setCurrentPassword(guess);
      change.setNewPassword("new password");
    });
    await page.act(({ change }) => change.submit());
    assert.deepEqual(page.now.change.errors, { proof: "رمز فعلی درست نیست." });
  }

  assert.deepEqual(page.calls, []);
  await page.close();
});

test("what a new password must be can be read before it is typed", async () => {
  const { page } = await run({ hasPassword: true });

  assert.equal(page.now.change.newPasswordRule, "دست‌کم ۸ نویسه.");
  await page.close();
});
