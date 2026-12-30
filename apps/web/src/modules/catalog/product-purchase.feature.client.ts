"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { match } from "ts-pattern";

import type { Notice } from "@/shared/lib";

import { type CartOutcome, useCart } from "@/modules/carts/features";
import { clampQuantity } from "@/shared/lib";
import { track } from "@/shared/lib/client";

import type { AwaitedProduct } from "./awaited.types";

import { usePricingTime } from "./_pricing-time.feature.client";
import * as purchase from "./_purchase-state.util";

/**
 * Buying a product: the chosen variant, the count, what it costs now, and the cart. With the variant in the cart the count
 * is the one of the cart. Null when no variant is on sale at all; a sold-out one still counts as on sale.
 */
export function useProductPurchase(product: AwaitedProduct) {
  const now = usePricingTime(product);
  const [variantId, setVariantId] = useState(() =>
    String(purchase.selectedVariant(product.variants, "")?.id ?? ""),
  );
  const selected = purchase.selectedVariant(product.variants, variantId);
  const [chosenQuantity, setChosenQuantity] = useState(1);
  const [isAdding, setAdding] = useState(false);
  const router = useRouter();
  const [notice, setNotice] = useState<Notice | null>(null);
  const {
    addItem,
    cart,
    openCart,
    pendingItemIds,
    removeItem,
    updateQuantity,
  } = useCart();

  if (!selected) return null;

  const variant = selected;
  const inCartItem = cart?.items.find((item) => item.variant.id === variant.id);
  const inCartQuantity = inCartItem?.quantity ?? 0;
  const isInCart = inCartQuantity > 0;
  const isSoldOut = purchase.isSoldOut(variant);
  const max = purchase.maxQuantity(variant);
  // A sold-out variant has nothing to count, so its price is that of one piece.
  const quantity = isInCart && !isSoldOut ? inCartQuantity : chosenQuantity;
  // The total comes from the same quote as the unit price, so the two agree at every moment.
  const { baseUnitPrice, effectiveUnitPrice, lineTotal, pricingSource } =
    purchase.variantQuote(variant, quantity, now);

  /** Shows a failed cart change; an accepted one shows `success` when it has one. */
  function report(outcome: CartOutcome, success?: string) {
    match(outcome)
      .with({ ok: true }, () => {
        if (success) setNotice({ text: success, tone: "success" });
      })
      .with({ ok: false }, ({ message: text }) =>
        setNotice({ text, tone: "danger" }),
      )
      .exhaustive();
  }

  async function changeQuantity(next: number) {
    const target = clampQuantity(next, 1, max);

    if (!isInCart || !inCartItem) {
      setChosenQuantity(target);

      return;
    }
    report(await updateQuantity(variant.id, target, inCartItem.id));
  }

  async function removeFromCart() {
    if (!inCartItem) return;
    const outcome = await removeItem(inCartItem.id, variant.id);

    if (outcome.ok) setChosenQuantity(1);
    report(outcome, "محصول از سبد خرید شما حذف شد.");
  }

  async function addToCart() {
    setAdding(true);
    setNotice(null);
    const outcome = await addItem({
      variantId: variant.id,
      quantity: chosenQuantity,
      product: {
        id: product.id,
        image: product.image ?? null,
        slug: product.slug,
        title: product.title,
      },
      productTitle: product.title,
      variantTitle: variant.title,
    });
    report(outcome, "محصول با موفقیت به سبد خرید افزوده شد.");
    if (outcome.ok) track({ amount: lineTotal, name: "add-to-cart", productId: product.id, quantity: chosenQuantity });
    setAdding(false);
  }

  return {
    add: { isPending: isAdding, run: addToCart },
    cart: {
      /** A change of this variant is on its way to the cart. */
      isPending: pendingItemIds.has(variant.id),
      open: openCart,
      /** By variant, for all variants of the cart. */
      quantities: new Map(cart?.items.map((item) => [item.variant.id, item.quantity])),
      /** Of the selected variant; 0 when it is not in the cart. */
      quantity: inCartQuantity,
      remove: removeFromCart,
    },
    isSoldOut,
    notice,
    /** The moment the prices are for. */
    now,
    prices: {
      lineTotal,
      /** The end of the variant's running sale, else null. */
      saleEndsAt: purchase.saleEnd(variant, now),
      stops: purchase.priceStops(variant, now),
      /** Of one unit at the current quantity. */
      unit: { baseUnitPrice, pricingSource, unitPrice: effectiveUnitPrice },
    },
    /** `change` keeps the count between 1 and the stock. */
    quantity: { change: changeQuantity, max, value: quantity },
    /** Loads the page again, for a variant that came back in stock after the page was drawn. */
    readStock: () => router.refresh(),
    variants: {
      offered: purchase.offeredVariants(product.variants),
      select: (id: string) => {
        setVariantId(id);
        setChosenQuantity(1);
        setNotice(null);
      },
      selected: variant,
    },
  };
}
