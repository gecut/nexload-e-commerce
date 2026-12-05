import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { RefundDestinationSaved } from "./_refund-destination-saved";

test("the saved message is a named group that can take focus programmatically", () => {
  const html = renderToStaticMarkup(<RefundDestinationSaved />);

  assert.match(html, /^<div[^>]*role="group"[^>]*tabindex="-1"/);
  assert.match(html, /^<div aria-label="اطلاعات حساب ثبت شد"/);
});
