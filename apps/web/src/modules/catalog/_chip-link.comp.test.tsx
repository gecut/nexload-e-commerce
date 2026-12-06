import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { ChipLink } from "./_chip-link.comp";

test("a chip link is at least a control tall and wide around its small chip", () => {
  const markup = renderToStaticMarkup(
    <ChipLink href="/shop?tags=autumn">پاییز</ChipLink>,
  );
  const link = /<a class="([^"]*)" href="\/shop\?tags=autumn"/.exec(markup)?.[1] ?? "";

  assert.match(link, /\bmin-h-control-sm\b/);
  assert.match(link, /\bmin-w-control-sm\b/);
  assert.ok(markup.includes("پاییز"));
});
