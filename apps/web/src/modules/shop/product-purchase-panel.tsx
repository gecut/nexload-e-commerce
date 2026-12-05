"use client";

import { Card } from "@heroui/react";
import Link from "next/link";
import { useState } from "react";

import { useCart } from "@/modules/cart";
import { readableApiError } from "@/shared/lib/api.client";
import { StatusMessage } from "@/shared/ui/status-message";

import type { AwaitedProduct } from "./types";

import { MobilePurchaseBar } from "./_mobile-purchase-bar";
import { ProductActions } from "./_product-actions";
import * as purchase from "./_purchase-state";
import { PurchaseSummary } from "./_purchase-summary";
import { TierPriceList } from "./_tier-price-list";
import { VariantSelector } from "./_variant-selector";
import { ProductTrustFeatures } from "./product-trust-features";

// The product contract does not carry `cart.maxQuantityPerLine`; the server
// enforces it, so the panel caps the quantity at the stock only.
const noPolicyMax = Number.POSITIVE_INFINITY;

type ProductPurchasePanelProps = {
  product: AwaitedProduct;
};

export function ProductPurchasePanel({ product }: ProductPurchasePanelProps) {
  const available = purchase.availableVariants(product.variants);
  const [variantId, setVariantId] = useState(String(available[0]?.id ?? ""));
  const selected = purchase.selectedVariant(product.variants, variantId);
  const [quantity, setQuantity] = useState(1);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [messageKind, setMessageKind] = useState<"danger" | "success">("success");
  const { addItem, cart, openCart, pendingItemIds, removeItem, updateQuantity } = useCart();

  if (purchase.isOutOfStock(product.variants) || !selected) return <OutOfStock />;

  const variant = selected;
  const inCartItem = cart?.items.find((item) => item.variant.id === variant.id);
  const inCartQuantity = inCartItem?.quantity ?? 0;
  const isInCart = inCartQuantity > 0;
  const isItemPending = pendingItemIds.has(variant.id);
  const max = purchase.maxQuantity(variant, noPolicyMax);
  const currentQuantity = isInCart ? inCartQuantity : quantity;
  const unitPrice = purchase.unitPrice(variant, currentQuantity);
  const lineTotal = inCartItem && isInCart
    ? inCartItem.lineTotal
    : purchase.lineTotal(variant, currentQuantity);
  const cartQuantities = new Map(cart?.items.map((item) => [item.variant.id, item.quantity]));

  function fail(error: unknown) {
    setMessageKind("danger");
    setMessage(readableApiError(error));
  }

  async function applyQuantity(target: number) {
    if (!isInCart || !inCartItem) {
      setQuantity(target);

      return;
    }
    try {
      await updateQuantity(variant.id, target, inCartItem.id);
    } catch (error) {
      fail(error);
    }
  }

  const changeQuantity = (next: number) => void applyQuantity(Math.max(1, Math.min(max, next)));

  async function removeFromCart() {
    if (!inCartItem) return;
    try {
      await removeItem(inCartItem.id, variant.id);
      setQuantity(1);
      setMessageKind("success");
      setMessage("محصول از سبد خرید شما حذف شد.");
    } catch (error) {
      fail(error);
    }
  }

  async function addToCart() {
    setPending(true);
    setMessage(null);
    try {
      await addItem({
        variantId: variant.id,
        quantity,
        product: { id: product.id, image: product.image ?? null, slug: product.slug, title: product.title },
        productTitle: product.title,
        variantTitle: variant.title,
        unitPrice,
      });
      setMessageKind("success");
      setMessage("محصول با موفقیت به سبد خرید افزوده شد.");
    } catch (error) {
      fail(error);
    } finally {
      setPending(false);
    }
  }

  return (
    <section aria-label="انتخاب مدل و خرید" className="flex flex-col gap-6">
      <Card className="bg-surface rounded-card border border-border/80 shadow-surface" variant="secondary">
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
              onTierPress={(minimum) => void applyQuantity(Math.min(max, minimum))}
              variant={variant}
            />
          </PurchaseSummary>

          <ProductActions
            isAdding={pending}
            isInCart={isInCart}
            onAdd={() => void addToCart()}
            onOpenCart={openCart}
            productId={product.id}
            productTitle={product.title}
            purchaseMessage={message ? <StatusMessage tone={messageKind}>{message}</StatusMessage> : null}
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

function OutOfStock() {
  return (
    <section aria-label="انتخاب مدل و خرید" className="flex flex-col gap-6">
      <div className="bg-surface grid justify-items-start gap-4 rounded-card border border-dashed border-border/80 p-7">
        <h2 className="type-section-title">این محصول فعلاً موجود نیست</h2>
        <p className="text-muted type-body">
          در حال حاضر موجودی مدل‌های این محصول به پایان رسیده است. می‌توانید
          سایر محصولات فروشگاه را بررسی فرمایید.
        </p>
        <Link
          className="rounded-control bg-accent text-accent-foreground inline-flex min-h-12 items-center px-6 type-body font-semibold shadow-surface transition-shadow hover:shadow-raised"
          href="/shop"
        >
          مشاهده سایر محصولات
        </Link>
      </div>
    </section>
  );
}
