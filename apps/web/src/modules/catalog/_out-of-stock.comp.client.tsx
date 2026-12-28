"use client";

import { LinkButton, StatusMessage } from "@/shared/ui";

import type { AwaitedProduct } from "./awaited.types";

import { ProductActions } from "./_product-actions.comp.client";

type OutOfStockProps = {
  productId: AwaitedProduct["id"];
};

/**
 * The product has no variant on sale at all, so there is no selector and nothing to ask a back-in-stock SMS for. A
 * sold-out variant is another case: `SoldOutVariant`. The wishlist stays so the visitor can still keep the product; share sits beside the title.
 */
export function OutOfStock({ productId }: OutOfStockProps) {
  return (
    <section aria-label="انتخاب مدل و خرید" className="flex flex-col gap-6">
      {/* Flat language: the purchase controls stand in space on the white page, with no card frame. */}
      <div className="grid gap-6">
        <StatusMessage tone="warning">
          این کالا در حال حاضر موجود نیست.
        </StatusMessage>

        <ProductActions
          isAdding={false}
          mode="out-of-stock"
          onAdd={() => {}}
          productId={productId}
          purchaseMessage={null}
        />

        <LinkButton href="/shop" size="lg" variant="secondary">
          مشاهده سایر محصولات
        </LinkButton>
      </div>
    </section>
  );
}
