import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { textOf } from "../../../test/dashboard-fixtures";
import { PrintSection, PrintSheet, PrintTickBox } from "./print-sheet.comp";

void test("a sheet is out of the screen and of the keyboard, and brings its own rules for the paper", () => {
  const html = renderToStaticMarkup(
    <PrintSheet title="برگه">
      <PrintSection title="بخش"><PrintTickBox /></PrintSection>
    </PrintSheet>,
  );

  assert.match(html, /^<div aria-hidden="true" class="print-sheet" dir="rtl">/u);
  assert.match(html, /\.print-sheet \{\s*display: none;/u);
  assert.match(html, /size: A4 portrait/u);
  assert.match(html, /\.print-sheet tr[^{]*\{\s*break-inside: avoid;/u);
  assert.ok(textOf(html.replace(/<style>.*<\/style>/su, "")).includes("|برگه|"));
  // A fixed layer would print on every page.
  assert.equal(/position:\s*fixed/u.test(html), false);
});
