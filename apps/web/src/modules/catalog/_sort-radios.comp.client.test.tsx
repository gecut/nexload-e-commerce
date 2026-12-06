import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { CatalogSortRadios } from "./_sort-radios.comp.client";

test("each sort option is a full-width row at least a control tall", () => {
  const markup = renderToStaticMarkup(
    <CatalogSortRadios isDisabled={false} onCommit={() => {}} onFocusChange={() => {}} value="newest" />,
  );
  const rows = [...markup.matchAll(/<label data-slot="radio-content"[^>]*class="([^"]*)"/g)].map((m) => m[1] ?? "");

  assert.equal(rows.length, 3);
  for (const row of rows) {
    assert.match(row, /\bmin-h-control-sm\b/);
    assert.match(row, /\bw-full\b/);
  }
});
