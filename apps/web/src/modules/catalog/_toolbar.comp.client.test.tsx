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
            error: null,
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
            routeCategory: null,
          }}
        >
          <CatalogCommandsContext
            value={{ commit: () => false, href: () => "/shop" }}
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

test("a pending update keeps the sort and mobile filter buttons focusable", () => {
  const found = buttons(renderPendingToolbar());

  // Four desktop sort buttons and two mobile triggers (filters, sort).
  assert.equal(found.length, 6);
  for (const button of found) {
    assert.doesNotMatch(button, /\sdisabled(="")?[\s/>]/);
    assert.match(button, /aria-disabled="true"/);
  }
});
