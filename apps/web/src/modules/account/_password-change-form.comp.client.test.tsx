import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import type { PasswordChange } from "./password-change.feature.client";

import { PasswordChangeForm } from "./_password-change-form.comp.client";

const nothing = () => undefined;
const later = async () => undefined;

function render(state: Partial<PasswordChange>, hasPassword = true) {
  const change: PasswordChange = {
    code: "",
    currentPassword: "",
    errors: {},
    isPending: false,
    newPassword: "",
    newPasswordRule: "دست‌کم ۸ نویسه.",
    proofKind: "password",
    sendCode: later,
    setCode: nothing,
    setCurrentPassword: nothing,
    setNewPassword: nothing,
    step: "change",
    submit: later,
    ...state,
  };

  return renderToStaticMarkup(
    <PasswordChangeForm
      change={change}
      currentPhone="09120000000"
      hasPassword={hasPassword}
      identitySecondsLeft={0}
      onCancel={nothing}
    />,
  );
}

test("the current and the new password carry the hints a password manager reads", () => {
  const html = render({});

  assert.match(html, /autoComplete="current-password"/i);
  assert.match(html, /autoComplete="new-password"/i);
});

test("a customer without a password first gets the offer of a code to their number", () => {
  const html = render({ proofKind: "code", step: "request" }, false);

  assert.match(html, /09120000000/);
  assert.doesNotMatch(html, /<input/);
});

test("after the code was sent, the code and the new password stand in one form", () => {
  const html = render({ proofKind: "code" }, false);

  assert.match(html, /id="password-identity-code"/);
  assert.match(html, /autoComplete="new-password"/i);
  assert.doesNotMatch(html, /autoComplete="current-password"/i);
});
