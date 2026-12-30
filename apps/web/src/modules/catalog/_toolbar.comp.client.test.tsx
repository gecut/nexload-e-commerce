import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { OverlayProvider } from "@/shared/ui";

import {
  CatalogCommandsContext,
  CatalogDataContext,
  CatalogStatusContext,
} from "./_context.hook.client";
import { CatalogToolbar } from "./_toolbar.comp.client";

function renderPendingToolbar() {
  return renderToStaticMarkup(
    <OverlayProvider>
      <CatalogDataContext
        value={{
          facets: { brands: [], categories: [], hasSale: false, priceRange: null, tags: [] },
          quantityOptions: [{ quantity: 6, savingPercent: 10 }],
          resultPage: 1,
          totalItems: 3,
          totalPages: 1,
        }}
      >
        <CatalogStatusContext
          value={{
            filters: {
              brand: [],
              category: null,
              inStock: false,
              max: null,
              min: null,
              onSale: false,
              page: 1,
              q: "",
              qty: 1,
              sort: "newest",
              tag: [],
            },
            identity: "test",
            pending: true,
          }}
        >
          <CatalogCommandsContext
            value={{ commit: () => {}, href: () => "/shop" }}
          >
            <CatalogToolbar />
          </CatalogCommandsContext>
        </CatalogStatusContext>
      </CatalogDataContext>
    </OverlayProvider>,
  );
}

function buttons(html: string) {
  return html.match(/<button\b[^>]*>/g) ?? [];
}

test("a pending update disables no button, so the focus stays and the next press counts", () => {
  const found = buttons(renderPendingToolbar());

  // Four desktop sort buttons and two mobile triggers (filters, sort).
  assert.equal(found.length, 6);
  for (const button of found) {
    assert.doesNotMatch(button, /\sdisabled(="")?[\s/>]/);
    assert.doesNotMatch(button, /aria-disabled/);
  }
});
