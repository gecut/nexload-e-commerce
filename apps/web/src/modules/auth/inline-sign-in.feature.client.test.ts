import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";
import { createElement, Fragment, type ReactNode, useState } from "react";

import { signedInEvent } from "@/shared/lib";

import type { SentCodes } from "./_sent-code.feature.client";

import { useInlineSignIn } from "./inline-sign-in.feature.client";

const challenge = { challengeToken: "token-2", expiresAt: "2026-12-30T10:00:00.000Z" };
const member = { isNewCustomer: false, requiresProfileCompletion: false, userId: 6 };
const skippedCartItems = [{ reason: "out-of-stock", title: "کلاه", variantId: 7 }];

/** Signs in with a code; `told` holds the event of the sign-in and the caller's own step, in order. */
async function signIn(verified: unknown, answers: Record<string, unknown> = {}) {
  const told: string[] = [];
  const page = await runFeature(() => useInlineSignIn({ onSignedIn: () => void told.push("caller goes on") }), {
    answers: { "POST /auth/otp/request": challenge, "POST /auth/otp/verify": verified, ...answers },
  });

  window.addEventListener(signedInEvent, () => void told.push("signed in"));
  assert.equal(page.now.stage.kind, "otp");
  await page.act(({ otp }) => otp.setPhone("09121234567"));
  await page.act(({ otp }) => otp.requestCode());
  await page.act(({ otp }) => otp.changeCode("123456"));

  return { page, told };
}

test("a member goes on where they were, once, and the page stays", async () => {
  const { page, told } = await signIn(member);

  assert.deepEqual(told, ["signed in", "caller goes on"]);
  assert.deepEqual(page.router, []);
  assert.deepEqual(page.left, []);
  await page.close();
});

test("a new customer gives the name in place, and only then goes on", async () => {
  const { page, told } = await signIn({ ...member, isNewCustomer: true }, { "POST /customers/profile": { customerId: 5, fullName: "علی محمدی" } });

  assert.equal(page.now.stage.kind, "name");
  assert.deepEqual(told, []);
  await page.act(({ name }) => {
    name.setFirstName("علی");
    name.setLastName("محمدی");
  });
  await page.act(({ name }) => name.save());

  assert.deepEqual(page.calls.at(-1), { body: { firstName: "علی", lastName: "محمدی" }, method: "POST", path: "/customers/profile" });
  assert.deepEqual(told, ["signed in", "caller goes on"]);
  assert.deepEqual(page.router, []);
  await page.close();
});

test("a name that is missing or refused keeps the visitor at the name", async () => {
  const { page, told } = await signIn(
    { ...member, requiresProfileCompletion: true },
    { "POST /customers/profile": refusal(503, "SERVICE_UNAVAILABLE", "فروشگاه پاسخ نمی‌دهد.") },
  );

  await page.act(({ name }) => name.setFirstName("علی"));
  await page.act(({ name }) => name.save());
  assert.deepEqual(page.now.name.notice, { text: "نام و نام خانوادگی را وارد کنید.", tone: "danger" });
  assert.equal(page.calls.length, 2);
  await page.act(({ name }) => name.setLastName("محمدی"));
  await page.act(({ name }) => name.save());

  assert.deepEqual(page.now.name.notice, { text: "فروشگاه پاسخ نمی‌دهد.", tone: "danger" });
  assert.equal(page.now.name.isPending, false);
  assert.equal(page.now.name.firstName, "علی");
  assert.deepEqual(told, []);
  await page.close();
});

test("products that could not join the cart are shown first, then the visitor goes on by a press", async () => {
  const { page, told } = await signIn({ ...member, skippedCartItems });

  assert.deepEqual(page.now.stage, { items: [{ reason: "out-of-stock", title: "کلاه", variantId: 7 }], kind: "skipped-cart", needsName: false });
  assert.deepEqual(told, []);
  await page.act(({ continueAfterNotice }) => continueAfterNotice());

  assert.deepEqual(told, ["signed in", "caller goes on"]);
  await page.close();
});

test("a new customer whose cart lost products reads that first and gives the name next", async () => {
  const { page, told } = await signIn({ ...member, isNewCustomer: true, skippedCartItems });

  assert.equal(page.now.stage.kind, "skipped-cart");
  await page.act(({ continueAfterNotice }) => continueAfterNotice());

  assert.equal(page.now.stage.kind, "name");
  assert.deepEqual(told, []);
  await page.close();
});

test("a phone number and a code from a Persian keyboard sign in like Latin digits", async () => {
  const page = await runFeature(() => useInlineSignIn({ onSignedIn: () => {} }), {
    answers: { "POST /auth/otp/request": challenge, "POST /auth/otp/verify": member },
  });

  await page.act(({ otp }) => otp.setPhone("۰۹۱۲۱۲۳۴۵۶۷"));
  await page.act(({ otp }) => otp.requestCode());
  await page.act(({ otp }) => otp.changeCode("۱۲۳۴۵۶"));

  assert.deepEqual(page.calls.map(({ body }) => body), [
    { phone: "09121234567" },
    { challengeToken: "token-2", code: "123456", phone: "09121234567" },
  ]);
  await page.close();
});

/** The gate around the sign-in: closing it takes the form away, and opening it brings a new one with the same codes. */
async function runInGate(answers: Record<string, unknown>) {
  const told: string[] = [];
  const sentCodesRef = { current: new Map() as SentCodes };
  let setOpen: (isOpen: boolean) => void = () => {};

  function Gate({ children }: { children: ReactNode }) {
    const [isOpen, change] = useState(true);

    setOpen = change;

    return createElement(Fragment, null, isOpen ? children : null);
  }
  const page = await runFeature(() => useInlineSignIn({ onSignedIn: () => void told.push("caller goes on"), sentCodesRef }), {
    answers,
    within: Gate,
  });

  window.addEventListener(signedInEvent, () => void told.push("signed in"));

  return { close: () => page.act(() => setOpen(false)), open: () => page.act(() => setOpen(true)), page, told };
}

test("a gate that is closed and opened again starts at the phone number, and that number goes on with the code it got", async () => {
  const { close, open, page, told } = await runInGate({ "POST /auth/otp/request": challenge, "POST /auth/otp/verify": member });

  await page.act(({ otp }) => otp.setPhone("09121234567"));
  await page.act(({ otp }) => otp.requestCode());
  await close();
  await open();
  assert.equal(page.now.otp.step, "phone");
  assert.equal(page.now.otp.phone, "");
  await page.act(({ otp }) => otp.setPhone("09121234567"));
  await page.act(({ otp }) => otp.requestCode());

  // The shop would refuse a second code within the minute.
  assert.equal(page.calls.length, 1);
  assert.equal(page.now.otp.step, "code");
  assert.ok(page.now.otp.secondsLeft > 50 && page.now.otp.secondsLeft <= 60);
  await page.act(({ otp }) => otp.changeCode("123456"));
  assert.deepEqual(page.calls.at(-1)?.body, { challengeToken: "token-2", code: "123456", phone: "09121234567" });
  assert.deepEqual(told, ["signed in", "caller goes on"]);
  await page.close();
});

test("a code that was used is not offered again", async () => {
  const { close, open, page } = await runInGate({ "POST /auth/otp/request": challenge, "POST /auth/otp/verify": member });

  await page.act(({ otp }) => otp.setPhone("09121234567"));
  await page.act(({ otp }) => otp.requestCode());
  await page.act(({ otp }) => otp.changeCode("123456"));
  await close();
  await open();
  await page.act(({ otp }) => otp.setPhone("09121234567"));
  await page.act(({ otp }) => otp.requestCode());

  assert.deepEqual(page.calls.map(({ path }) => path), ["/auth/otp/request", "/auth/otp/verify", "/auth/otp/request"]);
  await page.close();
});

test("a sign-in that ends after the gate was closed still tells the page and the caller, also without a name", async () => {
  let give: (answer: unknown) => void = () => {};
  const answer = new Promise((resolve) => {
    give = resolve;
  });
  const { close, page, told } = await runInGate({ "POST /auth/otp/request": challenge, "POST /auth/otp/verify": () => answer });

  await page.act(({ otp }) => otp.setPhone("09121234567"));
  await page.act(({ otp }) => otp.requestCode());
  await page.act(({ otp }) => otp.changeCode("123456"));
  await close();
  assert.deepEqual(told, []);
  await page.act(() => give({ ...member, isNewCustomer: true }));

  assert.deepEqual(told, ["signed in", "caller goes on"]);
  await page.close();
});

test("a new customer who closes the gate at the name is a member, so the page is told and nothing else runs", async () => {
  const { close, page, told } = await runInGate({ "POST /auth/otp/request": challenge, "POST /auth/otp/verify": { ...member, isNewCustomer: true } });

  await page.act(({ otp }) => otp.setPhone("09121234567"));
  await page.act(({ otp }) => otp.requestCode());
  await page.act(({ otp }) => otp.changeCode("123456"));
  assert.equal(page.now.stage.kind, "name");
  await close();

  assert.deepEqual(told, ["signed in"]);
  await page.close();
});
