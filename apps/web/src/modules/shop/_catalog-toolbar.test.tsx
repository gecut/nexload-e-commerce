import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { OverlayProvider } from "@/shared/ui/overlay";

import {
  CatalogCommandsContext,
  CatalogDataContext,
  CatalogStatusContext,
} from "./_catalog-context";
import { CatalogToolbar } from "./_catalog-toolbar";

function renderPendingToolbar() {
  return renderToStaticMarkup(
    <OverlayProvider>
      <CatalogDataContext
        value={{
          facets: { categories: [], priceRange: null, tags: [] },
          resultPage: 1,
          totalItems: 3,
          totalPages: 1,
        }}
      >
        <CatalogStatusContext
          value={{
            error: null,
            filters: {
              category: null,
              max: null,
              min: null,
              page: 1,
              q: "",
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

test("a pending update keeps the sort buttons and the mobile filter triggers focusable", () => {
  const found = buttons(renderPendingToolbar());

  // Three desktop sort buttons and four mobile triggers (category, price, tags, sort).
  assert.equal(found.length, 7);
  for (const button of found) {
    assert.doesNotMatch(button, /\sdisabled(="")?[\s/>]/);
    assert.match(button, /aria-disabled="true"/);
  }
});
