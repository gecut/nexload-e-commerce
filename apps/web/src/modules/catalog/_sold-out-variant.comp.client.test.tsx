import assert from "node:assert/strict";
import test from "node:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { OverlayProvider } from "@/shared/ui";

import { SoldOutVariant } from "./_sold-out-variant.comp.client";

const router = {
  back: () => {},
  bfcacheId: "0",
  forward: () => {},
  prefetch: () => {},
  push: () => {},
  refresh: () => {},
  replace: () => {},
};

function render(offersAlert: boolean) {
  return renderToStaticMarkup(
    <AppRouterContext.Provider value={router}>
      <OverlayProvider>
        <SoldOutVariant
          offersAlert={offersAlert}
          onInStock={() => {}}
          price={{ discountPercent: 20, normalUnitPrice: 100_000, pricingSource: "sale", unitPrice: 80_000 }}
          productId={7}
          saleEnd={{ at: "2026-12-29T14:30:00.000Z", text: "تا سه‌شنبه ۸ دی، ساعت ۱۸" }}
          variantId={13}
        />
      </OverlayProvider>
    </AppRouterContext.Provider>,
  );
}

test("a sold-out variant shows its price and the request, says it is no reservation, and sells nothing", () => {
  const html = render(true);

  assert.match(html, /۸۰٬۰۰۰/);
  assert.match(html, /ناموجود/);
  assert.match(html, /موجود شد خبرم کن/);
  assert.match(html, /رزرو نمی‌کند/);
  assert.match(html, /افزودن به علاقه‌مندی/);
  assert.doesNotMatch(html, /افزودن به سبد/);
});

test("the request is hidden while the shop cannot send the SMS", () => {
  const html = render(false);

  assert.doesNotMatch(html, /خبرم کن/);
  assert.match(html, /افزودن به علاقه‌مندی/);
});
