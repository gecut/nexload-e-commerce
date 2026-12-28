import assert from "node:assert/strict";
import test from "node:test";

import { isHeaderOnHero, isHomePath } from "./_header-on-hero.util";

test("the header sits on the hero only at the top of the home page with nothing open", () => {
  assert.equal(isHeaderOnHero({ isHomePath: true, overlayOpen: false, scrolled: false }), true);
});

test("the header leaves the hero once the page scrolls", () => {
  assert.equal(isHeaderOnHero({ isHomePath: true, overlayOpen: false, scrolled: true }), false);
});

test("the header leaves the hero while any overlay is open", () => {
  assert.equal(isHeaderOnHero({ isHomePath: true, overlayOpen: true, scrolled: false }), false);
});

test("the header is never on the hero outside the home page", () => {
  assert.equal(isHeaderOnHero({ isHomePath: false, overlayOpen: false, scrolled: false }), false);
  assert.equal(isHeaderOnHero({ isHomePath: false, overlayOpen: true, scrolled: true }), false);
});

test("the preview of the home page starts with the hero, like the home page itself", () => {
  assert.equal(isHomePath("/"), true);
  assert.equal(isHomePath("/preview/home"), true);
  assert.equal(isHomePath("/shop"), false);
  assert.equal(isHomePath("/preview"), false);
});
