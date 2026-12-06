"use client";

import { Card } from "@heroui/react";
import { useState } from "react";
import { match } from "ts-pattern";

import type { StatusMessageState } from "@/shared/ui";

import { type CartOutcome, useCart } from "@/modules/carts";
import { clampQuantity } from "@/shared/lib";
import { StatusMessage } from "@/shared/ui";

import type { AwaitedProduct } from "./awaited.types";

import { MobilePurchaseBar } from "./_mobile-purchase-bar.comp.client";
import { OutOfStock } from "./_out-of-stock.comp.client";
import { ProductActions } from "./_product-actions.comp.client";
import * as purchase from "./_purchase-state.util";
import { PurchaseSummary } from "./_purchase-summary.comp.client";
import { TierPriceList } from "./_tier-price-list.comp.client";
import { VariantSelector } from "./_variant-selector.comp.client";
import { ProductTrustFeatures } from "./product-trust-features.comp";

type ProductPurchasePanelProps = {
  product: AwaitedProduct;
};

export function ProductPurchasePanel({ product }: ProductPurchasePanelProps) {
  const available = purchase.availableVariants(product.variants);
  const [variantId, setVariantId] = useState(String(available[0]?.id ?? ""));
  const selected = purchase.selectedVariant(product.variants, variantId);
  const [quantity, setQuantity] = useState(1);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<StatusMessageState | null>(null);
  const {
    addItem,
    cart,
    openCart,
    pendingItemIds,
    removeItem,
    updateQuantity,
  } = useCart();

  if (purchase.isOutOfStock(product.variants) || !selected)
    return <OutOfStock productId={product.id} productTitle={product.title} />;

  const variant = selected;
  const inCartItem = cart?.items.find((item) => item.variant.id === variant.id);
  const inCartQuantity = inCartItem?.quantity ?? 0;
  const isInCart = inCartQuantity > 0;
  const isItemPending = pendingItemIds.has(variant.id);
  const max = purchase.maxQuantity(variant);
  const currentQuantity = isInCart ? inCartQuantity : quantity;
  const unitPrice = purchase.unitPrice(variant, currentQuantity);
  const lineTotal =
    inCartItem && isInCart
      ? inCartItem.lineTotal
      : purchase.lineTotal(variant, currentQuantity);
  const cartQuantities = new Map(
    cart?.items.map((item) => [item.variant.id, item.quantity]),
  );

  /** Shows a failed cart change; an accepted one shows `success` when it has one. */
  function report(outcome: CartOutcome, success?: string) {
    match(outcome)
      .with({ ok: true }, () => {
        if (success) setMessage({ text: success, tone: "success" });
      })
      .with({ ok: false }, ({ message: text }) =>
        setMessage({ text, tone: "danger" }),
      )
      .exhaustive();
  }

  async function applyQuantity(target: number) {
    if (!isInCart || !inCartItem) {
      setQuantity(target);

      return;
    }
    report(await updateQuantity(variant.id, target, inCartItem.id));
  }

  const changeQuantity = (next: number) =>
    void applyQuantity(clampQuantity(next, 1, max));

  async function removeFromCart() {
    if (!inCartItem) return;
    const outcome = await removeItem(inCartItem.id, variant.id);

    if (outcome.ok) setQuantity(1);
    report(outcome, "محصول از سبد خرید شما حذف شد.");
  }

  async function addToCart() {
    setPending(true);
    setMessage(null);
    const outcome = await addItem({
      variantId: variant.id,
      quantity,
      product: {
        id: product.id,
        image: product.image ?? null,
        slug: product.slug,
        title: product.title,
      },
      productTitle: product.title,
      variantTitle: variant.title,
      unitPrice,
    });
    report(outcome, "محصول با موفقیت به سبد خرید افزوده شد.");
    setPending(false);
  }

  return (
    <section aria-label="انتخاب مدل و خرید" className="flex flex-col gap-6">
      <Card
        className="bg-surface rounded-card border-border/80 shadow-surface border"
        variant="secondary"
      >
        <Card.Content className="grid gap-6 p-5 sm:p-7">
          <VariantSelector
            cartQuantities={cartQuantities}
            onSelect={(id) => {
              setVariantId(id);
              setQuantity(1);
            }}
            selected={variant}
            selectedId={variantId}
            variants={available}
          />

          <PurchaseSummary
            currentQuantity={currentQuantity}
            inCartQuantity={inCartQuantity}
            isItemPending={isItemPending}
            lineTotal={lineTotal}
            max={max}
            onOpenCart={openCart}
            onQuantityChange={changeQuantity}
            onRemove={() => void removeFromCart()}
            unitPrice={unitPrice}
            variant={variant}
          >
            <TierPriceList
              activeTier={purchase.activeTier(variant, currentQuantity)}
              isInCart={isInCart}
              onTierPress={(minimum) =>
                void applyQuantity(Math.min(max, minimum))
              }
              variant={variant}
            />
          </PurchaseSummary>

          <ProductActions
            isAdding={pending}
            mode={isInCart ? "in-cart" : "add"}
            onAdd={() => void addToCart()}
            onOpenCart={openCart}
            productId={product.id}
            productTitle={product.title}
            purchaseMessage={
              message ? (
                <StatusMessage tone={message.tone}>
                  {message.text}
                </StatusMessage>
              ) : null
            }
          />
        </Card.Content>
      </Card>

      <ProductTrustFeatures />

      <MobilePurchaseBar
        inCartQuantity={inCartQuantity}
        isItemPending={isItemPending}
        lineTotal={lineTotal}
        max={max}
        onAdd={() => void addToCart()}
        onQuantityChange={changeQuantity}
        onRemove={() => void removeFromCart()}
        pending={pending}
        productTitle={product.title}
      />
    </section>
  );
}
