import assert from "node:assert/strict";
import test from "node:test";

import { channelDisplayText } from "./channel-display-text.util";

test("a mobile reads in national format with Persian digits", () => {
  assert.equal(
    channelDisplayText({ handle: "+989123456789", kind: "phone" }),
    "۰۹۱۲ ۳۴۵ ۶۷۸۹",
  );
});

test("a landline keeps its stored value in Persian digits", () => {
  assert.equal(
    channelDisplayText({ handle: "+982100000000", kind: "phone" }),
    "+۹۸۲۱۰۰۰۰۰۰۰۰",
  );
});

test("a landline as the CMS stores it reads in Persian digits", () => {
  assert.equal(
    channelDisplayText({ handle: "02151701000", kind: "phone" }),
    "۰۲۱۵۱۷۰۱۰۰۰",
  );
});

test("an email is unchanged", () => {
  assert.equal(
    channelDisplayText({ handle: "a1@example.com", kind: "email" }),
    "a1@example.com",
  );
});
