import assert from "node:assert/strict";
import test from "node:test";

import { isKeyBlocked, isPressBlocked } from "./_preview-guard.util";

/** An element by the selectors it answers to, itself or through a parent. */
const element = (...matching: string[]) => ({
  closest: (selector: string) =>
    selector.split(", ").some((part) => matching.includes(part)) ? {} : null,
});

const link = element("a");
const jump = element("a", 'a[href^="#"]');
const heart = element("button");
const question = element("button", "#faq button[aria-expanded]");
const filter = element("button", "#faq [role=radio]");
const searchField = element("input");
const photo = element();

test("a link to another page and a button that changes something do nothing", () => {
  assert.equal(isPressBlocked(link), true);
  assert.equal(isPressBlocked(heart), true);
  assert.equal(isKeyBlocked(link, "Enter"), true);
  assert.equal(isKeyBlocked(heart, " "), true);
});

test("the arrow of the hero, a question and the filter of the questions still work", () => {
  for (const control of [jump, question, filter]) {
    assert.equal(isPressBlocked(control), false);
    assert.equal(isKeyBlocked(control, "Enter"), false);
    assert.equal(isKeyBlocked(control, " "), false);
  }
});

test("the page still scrolls: a press or a space outside a control passes", () => {
  assert.equal(isPressBlocked(photo), false);
  assert.equal(isKeyBlocked(photo, " "), false);
  assert.equal(isKeyBlocked(link, "Tab"), false);
});

test("a field takes text, but Enter does not send it", () => {
  assert.equal(isKeyBlocked(searchField, " "), false);
  assert.equal(isKeyBlocked(searchField, "Enter"), true);
});
