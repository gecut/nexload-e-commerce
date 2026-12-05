"use client";

import { Card } from "@heroui/react";

import { LinkButton } from "@/shared/ui/link-button";
import { StatusMessage } from "@/shared/ui/status-message";

import type { AwaitedProduct } from "./types";

import { ProductActions } from "./_product-actions";
import { ProductTrustFeatures } from "./product-trust-features";

type OutOfStockProps = {
  productId: AwaitedProduct["id"];
  productTitle: string;
};

/**
 * No variant has stock: no selector, stepper, tier list, add button or mobile
 * bar. Wishlist and share stay so the visitor can still keep the product.
 */
export function OutOfStock({ productId, productTitle }: OutOfStockProps) {
  return (
    <section aria-label="انتخاب مدل و خرید" className="flex flex-col gap-6">
      <Card
        className="bg-surface rounded-card border-border/80 shadow-surface border"
        variant="secondary"
      >
        <Card.Content className="grid gap-6 p-5 sm:p-7">
          <StatusMessage tone="warning">
            این کالا در حال حاضر موجود نیست.
          </StatusMessage>

          <ProductActions
            isAdding={false}
            mode="out-of-stock"
            onAdd={() => {}}
            onOpenCart={() => {}}
            productId={productId}
            productTitle={productTitle}
            purchaseMessage={null}
          />

          <LinkButton href="/shop" size="lg" variant="secondary">
            مشاهده سایر محصولات
          </LinkButton>
        </Card.Content>
      </Card>

      <ProductTrustFeatures />
    </section>
  );
}
