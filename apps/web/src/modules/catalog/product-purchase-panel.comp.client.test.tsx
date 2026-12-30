import assert from "node:assert/strict";
import test from "node:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { CartProvider } from "@/modules/carts/features";
import { checkedRadioValues } from "@/shared/lib";
import { OverlayProvider } from "@/shared/ui";

import type { PurchaseVariant } from "./_purchase-state.util";
import type { AwaitedProduct } from "./awaited.types";

import { ProductPurchasePanel } from "./product-purchase-panel.comp.client";

const router = {
  back: () => {},
  bfcacheId: "0",
  forward: () => {},
  prefetch: () => {},
  push: () => {},
  refresh: () => {},
  replace: () => {},
};

const asOf = "2026-12-20T08:30:00.000Z";
const sale = { endsAt: "2026-12-29T14:30:00.000Z", price: 80_000, startsAt: asOf };

// Literal fixture: only the fields the panel reads.
const variant: PurchaseVariant = {
  active: true,
  id: 21,
  price: 100_000,
  pricingTiers: [{ discountBasisPoints: 1000, minimumQuantity: 5, unitPrice: 90_000 }],
  sale: null,
  sku: "SKU-21",
  stockQuantity: 10,
  title: "مدل یک",
};

function render(variants: PurchaseVariant[], changes: Partial<AwaitedProduct> = {}) {
  const product = {
    asOf,
    id: 7,
    image: null,
    slug: "cap",
    stockAlertsOffered: true,
    title: "کلاه",
    variants,
    ...changes,
  } as unknown as AwaitedProduct;

  return renderToStaticMarkup(
    <AppRouterContext.Provider value={router}>
      <OverlayProvider>
        <CartProvider>
          <ProductPurchasePanel notes={[]} product={product} />
        </CartProvider>
      </OverlayProvider>
    </AppRouterContext.Provider>,
  );
}

test("a running sale shows the struck price, the percent and its end in words", () => {
  const html = render([{ ...variant, sale }]);

  assert.match(html, /<del[^>]*>.*۱۰۰٬۰۰۰<\/del>/);
  assert.match(html, /۲۰٪<span class="sr-only"> تخفیف<\/span>/);
  assert.match(html, /تا سه‌شنبه ۸ دی، ساعت ۱۸/);
  // The tier gives less than the sale, so there is no quantity ruler.
  assert.doesNotMatch(html, /tier-ruler-label/);
});

test("a sale of later is not told before it starts", () => {
  const html = render([{ ...variant, sale: { ...sale, startsAt: "2026-12-21T08:30:00.000Z" } }]);

  assert.doesNotMatch(html, /<del|تا سه‌شنبه/);
  assert.match(html, /tier-ruler-label/);
});

test("the first variant to buy is chosen, not a sold-out one before it", () => {
  const html = render([{ ...variant, id: 20, stockQuantity: 0 }, variant]);

  assert.deepEqual(checkedRadioValues(html), ["21"]);
  assert.match(html, /افزودن به سبد/);
  assert.match(html, /data-mobile-purchase-bar/);
});

test("with everything sold out a variant can still be chosen and asked for, and nothing sells", () => {
  const html = render([20, 21].map((id) => ({ ...variant, id, stockQuantity: 0 })));

  assert.deepEqual(checkedRadioValues(html), ["20"]);
  assert.match(html, /موجود شد خبرم کن/);
  assert.doesNotMatch(html, /افزودن به سبد|data-mobile-purchase-bar/);
});

test("the back-in-stock request is hidden when the shop does not offer it", () => {
  const html = render([{ ...variant, stockQuantity: 0 }], { stockAlertsOffered: false });

  assert.doesNotMatch(html, /خبرم کن/);
});
