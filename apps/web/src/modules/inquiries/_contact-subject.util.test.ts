import assert from "node:assert/strict";
import test from "node:test";

import { contactSubjectFromSearch } from "./_contact-subject.util";

test("a subject in the query is returned trimmed", () => {
  assert.equal(
    contactSubjectFromSearch({ subject: "  درخواست سفارش اختصاصی " }),
    "درخواست سفارش اختصاصی",
  );
});

test("a subject over 180 characters is dropped", () => {
  assert.equal(contactSubjectFromSearch({ subject: "a".repeat(181) }), "");
});

test("a subject of exactly 180 characters is kept", () => {
  assert.equal(
    contactSubjectFromSearch({ subject: "a".repeat(180) }),
    "a".repeat(180),
  );
});

test("a repeated subject uses the first value", () => {
  assert.equal(contactSubjectFromSearch({ subject: ["اول", "دوم"] }), "اول");
});

test("an absent subject is empty", () => {
  assert.equal(contactSubjectFromSearch({}), "");
});
