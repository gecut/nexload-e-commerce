import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { AboutSection } from "./_about.comp";

test("the story link is at least a control tall", () => {
  const markup = renderToStaticMarkup(<AboutSection />);
  const link = /<a class="([^"]*)" href="\/about-us"/.exec(markup)?.[1] ?? "";

  assert.match(link, /\bmin-h-control(-sm)?\b/);
});
