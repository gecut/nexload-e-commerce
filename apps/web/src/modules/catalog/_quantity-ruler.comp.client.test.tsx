import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { CatalogCommandsContext, CatalogDataContext, CatalogStatusContext } from "./_context.hook.client";
import { CatalogQuantityRuler } from "./_quantity-ruler.comp.client";

function render(qty: number, quantityOptions = [{ quantity: 6, savingPercent: 10 }, { quantity: 24, savingPercent: 30 }]) {
  return renderToStaticMarkup(
    <CatalogDataContext value={{ facets: { brands: [], categories: [], hasSale: false, priceRange: null, tags: [] }, quantityOptions, resultPage: 1, totalItems: 3, totalPages: 1 }}>
      <CatalogStatusContext
        value={{
          error: null,
          filters: { brand: [], category: null, inStock: false, max: null, min: null, onSale: false, page: 1, q: "", qty, sort: "newest", tag: [] },
          identity: "test",
          pending: false,
          routeCategory: null,
        }}
      >
        <CatalogCommandsContext value={{ commit: () => true, href: () => "/shop" }}>
          <CatalogQuantityRuler />
        </CatalogCommandsContext>
      </CatalogStatusContext>
    </CatalogDataContext>,
  );
}

test("the ruler is one labelled radio group with a stop per real threshold", () => {
  const html = render(1);

  assert.match(html, /role="radiogroup"[^>]*aria-labelledby="quantity-ruler-label"|aria-labelledby="quantity-ruler-label"[^>]*role="radiogroup"/);
  assert.equal(html.match(/role="radio"/g)?.length, 3);
  assert.match(html, /تا ۳۰٪ کمتر/);
});

test("a quantity between thresholds selects the stop it reached", () => {
  const html = render(12);
  const checked = html.match(/<button[^>]*aria-checked="true"[^>]*>/g) ?? [];

  assert.equal(checked.length, 1);
  assert.match(checked.join(""), /aria-label="[^"]*۶ عدد/);
});

test("no thresholds, no ruler", () => {
  assert.equal(render(1, []), "");
});
