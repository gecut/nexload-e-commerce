import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { HeroSection } from "./_hero.comp";

const markup = renderToStaticMarkup(<HeroSection target="about" variant="full" />);
const compact = renderToStaticMarkup(<HeroSection target="products" variant="compact" />);

test("the hero clears the fixed header with the header-clear token", () => {
  assert.match(markup, /pt-header-clear/);
  assert.doesNotMatch(markup, /pt-28/);
});

test("the hero is full accent blue, at least 90svh, with no grid pattern", () => {
  assert.match(markup, /bg-accent/);
  assert.match(markup, /landing-hero-min-height/);
  assert.doesNotMatch(markup, /linear-gradient/);
});

test("the hero ends in a curve with a down arrow linking to the first section below", () => {
  assert.match(
    markup,
    /<svg[^>]*aria-hidden="true"[^>]*preserveAspectRatio="none"|<svg[^>]*preserveAspectRatio="none"[^>]*aria-hidden="true"/,
  );
  assert.match(
    markup,
    /href="#about"[^>]*aria-label="ادامه صفحه"|aria-label="ادامه صفحه"[^>]*href="#about"/,
  );
});

test("the hero shows the cutouts from the list and no person photo", () => {
  assert.equal((markup.match(/data-hero-cutout/g) ?? []).length, 2);
  assert.doesNotMatch(markup, /hero-person/);
});

test("the primary action is a white button with accent text", () => {
  assert.match(
    markup,
    /<a\b(?=[^>]*href="\/shop")(?=[^>]*class="[^"]*\bbg-white\b)(?=[^>]*class="[^"]*\btext-accent\b)/,
  );
});

test("the arrow follows the first section, and a page without sections has no arrow", () => {
  assert.match(compact, /href="#products"/);
  assert.doesNotMatch(compact, /href="#about"/);
  assert.doesNotMatch(
    renderToStaticMarkup(<HeroSection target={null} variant="full" />),
    /href="#/,
  );
});

test("the compact hero keeps the title, the actions, the cutouts and the ground the header reads", () => {
  assert.match(compact, /data-landing-hero/);
  assert.match(compact, /pt-header-clear/);
  assert.match(compact, /bg-accent/);
  assert.equal((compact.match(/<h1\b/g) ?? []).length, 1);
  assert.equal((compact.match(/data-hero-cutout/g) ?? []).length, 2);
  assert.match(compact, /href="\/shop"/);
  assert.match(compact, /href="\/about-us"/);
});

test("only the full hero claims the height of the screen", () => {
  assert.doesNotMatch(compact, /min-height/);
});
