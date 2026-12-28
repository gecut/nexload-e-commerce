"use client";

import type { PurchaseVariant } from "./_purchase-state.util";
import type { UnitPriceProps } from "./_unit-price.comp";

import { ProductActions } from "./_product-actions.comp.client";
import { SaleEnd } from "./_sale-end.comp";
import { StockAlert } from "./_stock-alert.comp.client";
import { UnitPrice } from "./_unit-price.comp";

export type SoldOutVariantProps = {
  /** The shop can send the back-in-stock SMS. */
  offersAlert: boolean;
  /** See `StockAlertProps`. */
  onInStock: () => void;
  price: UnitPriceProps;
  productId: number | string;
  saleEndsAt: null | string;
  variantId: PurchaseVariant["id"];
};

/**
 * What stands in place of the purchase block while the chosen variant is sold out: the same price block, now with
 * «ناموجود», then the back-in-stock request and the wishlist. No stepper and no add button.
 */
export function SoldOutVariant({ offersAlert, onInStock, price, productId, saleEndsAt, variantId }: SoldOutVariantProps) {
  return (
    <div className="grid gap-4">
      <div className="bg-surface rounded-card grid gap-3 p-4">
        <dl className="grid grid-cols-2 gap-4">
          <UnitPrice {...price} />
          <div className="grid content-start gap-1 text-end">
            <dt className="text-muted type-caption">موجودی</dt>
            <dd className="type-section-title text-foreground font-semibold">ناموجود</dd>
          </div>
        </dl>
        {saleEndsAt === null ? null : <SaleEnd endsAt={saleEndsAt} />}
      </div>

      {/* Keyed by the variant: a message about one variant never stays under another. */}
      {offersAlert ? <StockAlert key={String(variantId)} onInStock={onInStock} variantId={variantId} /> : null}

      <ProductActions
        isAdding={false}
        mode="out-of-stock"
        onAdd={() => {}}
        productId={productId}
        purchaseMessage={null}
      />
    </div>
  );
}
