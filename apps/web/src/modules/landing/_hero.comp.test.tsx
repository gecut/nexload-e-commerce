import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { HeroSection } from "./_hero.comp";

const markup = renderToStaticMarkup(<HeroSection />);

test("the hero clears the fixed header with the header-clear token", () => {
  assert.match(markup, /pt-header-clear/);
  assert.doesNotMatch(markup, /pt-28/);
});

test("the hero content starts at the top on mobile and centres from md", () => {
  assert.match(markup, /justify-start/);
  assert.match(markup, /md:justify-center/);
  assert.doesNotMatch(markup, /items-center justify-center/);
});

test("the hero title block adds no extra top margin", () => {
  assert.doesNotMatch(markup, /relative mt-4/);
});
