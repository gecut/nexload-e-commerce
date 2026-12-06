import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { ProductReviews } from "./product-reviews.comp.client";

test("the submit result has a live region on the page, outside the dialog, so the copy outlives the dialog", () => {
  const html = renderToStaticMarkup(
    <ProductReviews
      initial={{ items: [], page: 1, rating: null, totalItems: 0, totalPages: 0 }}
      productId={1}
    />,
  );

  // The dialog is closed, so any live region in the markup belongs to the page.
  assert.doesNotMatch(html, /role="dialog"/);
  assert.match(html, /<div aria-live="polite" role="status"><\/div>/);
  assert.match(html, /<div role="alert"><\/div>/);
});
