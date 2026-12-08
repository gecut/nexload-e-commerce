import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { HeroSection } from "./_hero.comp";

const markup = renderToStaticMarkup(<HeroSection />);

test("the hero clears the fixed header with the header-clear token", () => {
  assert.match(markup, /pt-header-clear/);
  assert.doesNotMatch(markup, /pt-28/);
});

test("the hero is full accent blue, at least 90svh, with no grid pattern", () => {
  assert.match(markup, /bg-accent/);
  assert.match(markup, /landing-hero-min-height/);
  assert.doesNotMatch(markup, /linear-gradient/);
});

test("the hero ends in a curve with a down arrow linking to the about section", () => {
  assert.match(
    markup,
    /<svg[^>]*aria-hidden="true"[^>]*preserveAspectRatio="none"|<svg[^>]*preserveAspectRatio="none"[^>]*aria-hidden="true"/,
  );
  assert.match(
    markup,
    /href="#about"[^>]*aria-label="ادامه صفحه"|aria-label="ادامه صفحه"[^>]*href="#about"/,
  );
});

test("the hero shows the hats from the list and no person photo", () => {
  assert.equal((markup.match(/data-hero-hat/g) ?? []).length, 2);
  assert.doesNotMatch(markup, /hero-person/);
});

test("the primary action is a white button with accent text", () => {
  assert.match(
    markup,
    /<a\b(?=[^>]*href="\/shop")(?=[^>]*class="[^"]*\bbg-white\b)(?=[^>]*class="[^"]*\btext-accent\b)/,
  );
});
