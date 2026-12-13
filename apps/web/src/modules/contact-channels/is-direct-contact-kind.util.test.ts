import assert from "node:assert/strict";
import test from "node:test";

import { isDirectContactKind } from "./is-direct-contact-kind.util";

test("phone and email are direct contact kinds", () => {
  assert.equal(isDirectContactKind("phone"), true);
  assert.equal(isDirectContactKind("email"), true);
});

test("every social kind is not a direct contact kind", () => {
  for (const kind of ["instagram", "telegram", "whatsapp", "eitaa", "bale", "rubika", "soroush", "aparat", "linkedin", "youtube", "x"] as const) {
    assert.equal(isDirectContactKind(kind), false, kind);
  }
});
