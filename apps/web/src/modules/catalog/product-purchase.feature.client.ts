"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { match } from "ts-pattern";

import type { Notice } from "@/shared/lib";

import { type CartOutcome, useCart, useCartCheckoutLink } from "@/modules/carts/features";
import { clampQuantity } from "@/shared/lib";
import { track } from "@/shared/lib/client";

import type { AwaitedProduct } from "./awaited.types";

import { usePricingTime } from "./_pricing-time.feature.client";
import * as purchase from "./_purchase-state.util";
import { saleEndText } from "./_sale-end.util";

export type ProductPurchase = NonNullable<ReturnType<typeof useProductPurchase>>;

type VariantId = purchase.PurchaseVariant["id"];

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
  // An answer can come after the visitor chose another variant, so these name the variant they are about.
  const [adding, setAdding] = useState<ReadonlySet<VariantId>>(new Set());
  const [notices, setNotices] = useState<ReadonlyMap<VariantId, Notice>>(new Map());
  /** Knows of a press before the next render, so a double press adds once. */
  const addingNow = useRef(new Set<VariantId>());
  const router = useRouter();
  const {
    addItem,
    cart,
    openCart,
    pendingItemIds,
    removeItem,
    updateQuantity,
  } = useCart();
  const checkout = useCartCheckoutLink();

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
  const quote = purchase.variantQuote(variant, quantity, now);
  const saleEndsAt = purchase.saleEnd(variant, now);
  const offered = purchase.offeredVariants(product.variants).map((item): purchase.OfferedVariant => ({
    ...item,
    inCartQuantity: cart?.items.find((line) => line.variant.id === item.id)?.quantity ?? 0,
    isSoldOut: purchase.isSoldOut(item),
    unitPrice: purchase.variantQuote(item, 1, now).effectiveUnitPrice,
  }));

  /** Keeps the message about the variant of this press, whichever is chosen when it comes; null takes it away. */
  function setNotice(next: Notice | null) {
    setNotices((current) => {
      const others = [...current].filter(([id]) => id !== variant.id);

      return new Map(next ? [...others, [variant.id, next]] : others);
    });
  }

  function setAddingNow(isAdding: boolean) {
    if (isAdding) addingNow.current.add(variant.id);
    else addingNow.current.delete(variant.id);
    setAdding(new Set(addingNow.current));
  }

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
    // Now and not with the answer: by then the visitor may have chosen another count. Until it is gone, the cart's count shows.
    setChosenQuantity(1);
    report(await removeItem(inCartItem.id, variant.id), "محصول از سبد خرید شما حذف شد.");
  }

  async function addToCart() {
    if (addingNow.current.has(variant.id)) return;
    setAddingNow(true);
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
    if (outcome.ok) track({ amount: quote.lineTotal, name: "add-to-cart", productId: product.id, quantity: chosenQuantity });
    setAddingNow(false);
  }

  return {
    add: { isPending: adding.has(variant.id), run: addToCart },
    cart: {
      /** A change of this variant is on its way to the cart. */
      isPending: pendingItemIds.has(variant.id),
      open: openCart,
      /** Of the selected variant; 0 when it is not in the cart. */
      quantity: inCartQuantity,
      remove: removeFromCart,
    },
    /** The way on, for a model in the cart. */
    checkout,
    /** The last pieces of the selected variant are there; `quantity.max` says how many. */
    isLowStock: purchase.isLowStock(variant),
    /** Nothing of the selected variant can be bought, so there is no count to choose and no total. */
    isSoldOut,
    /** The last message about the selected variant. A refusal that came while another variant was chosen waits here. */
    notice: notices.get(variant.id) ?? null,
    /** The selected variant is sold out and the shop can tell when it is back: `useStockAlert`. */
    offersStockAlert: isSoldOut && product.stockAlertsOffered,
    prices: {
      lineTotal: quote.lineTotal,
      /** The end of the variant's running sale, also in words, else null. */
      saleEnd: saleEndsAt === null ? null : { at: saleEndsAt, text: saleEndText(saleEndsAt) },
      /** One piece, then every count with a lower price. A single stop means that the count changes no price. */
      stops: purchase.chosenPriceStops(variant, quantity, now),
      /** Of one unit at the current quantity. */
      unit: purchase.unitPriceOf(quote),
    },
    /** `change` keeps the count between 1 and the stock. */
    quantity: { change: changeQuantity, max, value: quantity },
    /**
     * Loads the page again, for a variant that came back in stock after the page was drawn. The purchase then takes the
     * place of the back-in-stock request, so the look first moves the focus to something that stays.
     */
    readStock: () => router.refresh(),
    variants: {
      /** One piece of every model costs the same, so a price beside each name says nothing. */
      haveOnePrice: new Set(offered.map(({ unitPrice }) => unitPrice)).size === 1,
      /** The models to choose from. A sold-out one can be chosen too. */
      offered,
      select: (id: string) => {
        setVariantId(id);
        setChosenQuantity(1);
        // The message of the model that the visitor leaves was read. A success of the next one is old: its cart state shows it.
        setNotices((current) => new Map([...current].filter(([key, { tone }]) => key !== variant.id && !(String(key) === id && tone === "success"))));
      },
      selected: variant,
    },
  };
}
