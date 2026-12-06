import assert from "node:assert/strict";
import test from "node:test";

import { isMaskedSecret, maskSecret, openSecret, sealSecret } from "./secret-box.util";

const KEY_MATERIAL = "test-only-sms-settings-key-material-0001";

test("a sealed secret opens to the plain text", () => {
  assert.equal(openSecret(sealSecret("provider-key-1234", KEY_MATERIAL), KEY_MATERIAL), "provider-key-1234");
});

test("two seals of the same text differ", () => {
  assert.notEqual(sealSecret("provider-key-1234", KEY_MATERIAL), sealSecret("provider-key-1234", KEY_MATERIAL));
});

test("a sealed secret has the v1 format with four base64url parts", () => {
  assert.match(sealSecret("provider-key-1234", KEY_MATERIAL), /^v1\.[\w-]+\.[\w-]+\.[\w-]+$/u);
});

test("a changed character in the sealed text opens as null", () => {
  const sealed = sealSecret("provider-key-1234", KEY_MATERIAL);
  // The first character of the ciphertext part carries 6 significant bits, unlike a trailing one.
  const start = sealed.lastIndexOf(".") + 1;
  const tampered = `${sealed.slice(0, start)}${sealed[start] === "A" ? "B" : "A"}${sealed.slice(start + 1)}`;

  assert.equal(openSecret(tampered, KEY_MATERIAL), null);
});

test("a wrong key opens as null", () => {
  assert.equal(openSecret(sealSecret("provider-key-1234", KEY_MATERIAL), "another-key-material-of-enough-length"), null);
});

test("a malformed sealed text opens as null", () => {
  assert.equal(openSecret("not-sealed", KEY_MATERIAL), null);
  assert.equal(openSecret("v2.a.b.c", KEY_MATERIAL), null);
});

test("the mask shows the last 4 characters", () => {
  assert.equal(maskSecret("abcdefgh1234"), "••••1234");
});

test("the mask hides a secret shorter than 8 characters completely", () => {
  assert.equal(maskSecret("abc1234"), "••••");
});

test("a mask is recognized and a plain value is not", () => {
  assert.equal(isMaskedSecret("••••1234"), true);
  assert.equal(isMaskedSecret("••••"), true);
  assert.equal(isMaskedSecret("abcd"), false);
});
