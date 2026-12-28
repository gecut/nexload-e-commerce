import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";

import { createPreviewToken, isPreviewToken } from "./_preview-token.service";

const MINUTE = 60_000;
const secret = "fixture-preview-secret";
// 10:02 UTC, two minutes after the start of a step.
const now = Date.UTC(2026, 11, 27, 10, 2);
const token = createPreviewToken({ now, secret });

const isValid = (value: string, at = now, key = secret) => isPreviewToken({ now: at, secret: key, token: value });
const [body = "", signature = ""] = token.split(".");

test("a new token opens the draft for the rest of its hour", () => {
  assert.equal(isValid(token), true);
  assert.equal(isValid(token, Date.UTC(2026, 11, 27, 10, 59, 59)), true);
});

test("a token is refused one hour after its step began", () => {
  assert.equal(isValid(token, Date.UTC(2026, 11, 27, 11, 0)), false);
  assert.equal(isValid(token, now + 24 * 60 * MINUTE), false);
});

test("saves in the same five minutes give the same token, so the preview does not load again", () => {
  assert.equal(createPreviewToken({ now: now + 2 * MINUTE, secret }), token);
  assert.notEqual(createPreviewToken({ now: now + 3 * MINUTE, secret }), token);
});

test("a changed, cut or foreign token is refused", () => {
  const laterBody = createPreviewToken({ now: now + 30 * MINUTE, secret }).split(".")[0] ?? "";

  assert.equal(isValid(`${laterBody}.${signature}`), false);
  assert.equal(isValid(`${body}.${signature.slice(0, -1)}`), false);
  assert.equal(isValid(`${token}.${signature}`), false);
  assert.equal(isValid(body), false);
  assert.equal(isValid(`${body}.`), false);
  assert.equal(isValid("نشانه"), false);
  assert.equal(isValid(token, now, "another-secret"), false);
});

test("the secret itself is not the key, so another signature of the CMS is never a preview token", () => {
  const signedWithSecret = createHmac("sha256", secret).update(body).digest("base64url");

  assert.equal(isValid(`${body}.${signedWithSecret}`), false);
});

test("a token from a clock that is more than one step ahead is refused", () => {
  assert.equal(isValid(createPreviewToken({ now: now + 30 * MINUTE, secret })), false);
});
