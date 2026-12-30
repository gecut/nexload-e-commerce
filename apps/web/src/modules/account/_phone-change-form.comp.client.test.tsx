import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import type { PhoneChange } from "./phone-change.feature.client";

import { PhoneChangeForm } from "./_phone-change-form.comp.client";

const nothing = () => undefined;
const later = async () => undefined;

function render(state: Partial<PhoneChange>) {
  const change: PhoneChange = {
    confirmCode: "",
    confirmSecondsLeft: 60,
    editPhone: nothing,
    errors: {},
    identityCode: "",
    isPending: false,
    password: "",
    phone: "",
    proofKind: "password",
    resendConfirmCode: later,
    resendIdentityCode: later,
    setPassword: nothing,
    setPhone: nothing,
    step: "details",
    submit: later,
    switchToCodeProof: nothing,
    typeConfirmCode: nothing,
    typeIdentityCode: nothing,
    ...state,
  };

  return renderToStaticMarkup(
    <PhoneChangeForm
      change={change}
      currentPhone="09120000000"
      identitySecondsLeft={0}
      onCancel={nothing}
    />,
  );
}

test("the first step asks for the new number and the current password together", () => {
  const html = render({});

  assert.match(html, /name="new-phone"/);
  assert.match(html, /autoComplete="current-password"/i);
});

test("without a password the first step names the number that gets the first code", () => {
  const html = render({ proofKind: "code" });

  assert.doesNotMatch(html, /type="password"/);
  assert.match(html, /09120000000/);
});

test("each code step names the number its code went to", () => {
  assert.match(
    render({ phone: "09121111111", proofKind: "code", step: "identity" }),
    /09120000000/,
  );
  const confirm = render({ phone: "09121111111", step: "confirm" });

  assert.match(confirm, /09121111111/);
  assert.doesNotMatch(confirm, /09120000000/);
});

test("a refused field is marked invalid, so the focus can go to it", () => {
  assert.match(
    render({ errors: { phone: "این شماره برای حساب دیگری است." } }),
    /<input[^>]*aria-invalid="true"[^>]*name="new-phone"|<input[^>]*name="new-phone"[^>]*aria-invalid="true"/,
  );
  assert.match(
    render({ errors: { code: "کد درست نیست." }, step: "confirm" }),
    /<input[^>]*aria-invalid="true"/,
  );
});

test("a pending step cannot be sent again", () => {
  const [button = ""] =
    /<button[^>]*button--primary[^>]*>/.exec(render({ isPending: true })) ?? [];

  assert.match(button, /aria-disabled="true"/);
});
