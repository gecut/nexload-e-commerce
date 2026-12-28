"use client";

import { CheckCircle } from "@solar-icons/react-perf/category/ui/Linear";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { match } from "ts-pattern";

import type { StatusMessageState } from "@/shared/ui";

import { type CartOutcome, useCart } from "@/modules/carts";
import { clampQuantity } from "@/shared/lib";
import { track } from "@/shared/lib/client";
import { StatusMessage } from "@/shared/ui";

import type { AwaitedProduct } from "./awaited.types";

import { MobilePurchaseBar } from "./_mobile-purchase-bar.comp.client";
import { OutOfStock } from "./_out-of-stock.comp.client";
import { usePricingTime } from "./_pricing-time.hook.client";
import { ProductActions } from "./_product-actions.comp.client";
import * as purchase from "./_purchase-state.util";
import { PurchaseSummary } from "./_purchase-summary.comp.client";
import { SoldOutVariant } from "./_sold-out-variant.comp.client";
import { TierRuler } from "./_tier-ruler.comp.client";
import { VariantSelector } from "./_variant-selector.comp.client";

type ProductPurchasePanelProps = {
  /** Store-wide notes shown in one quiet line under the actions: shipping, returns, payment. */
  notes: readonly string[];
  product: AwaitedProduct;
};

/** Store-wide notes in quiet wrapping text; each note leads with a small check, so a wrap never strands a separator. */
function PurchaseNotes({ notes }: { notes: readonly string[] }) {
  if (notes.length === 0) return null;

  return (
    <ul
      aria-label="شرایط خرید"
      className="text-muted type-caption flex flex-wrap gap-x-4 gap-y-1.5"
    >
      {notes.map((note) => (
        <li key={note} className="inline-flex items-center gap-1.5">
          <CheckCircle aria-hidden="true" className="size-3.5 shrink-0" />
          {note}
        </li>
      ))}
    </ul>
  );
}

export function ProductPurchasePanel({
  notes,
  product,
}: ProductPurchasePanelProps) {
  const now = usePricingTime(product);
  const [variantId, setVariantId] = useState(() =>
    String(purchase.selectedVariant(product.variants, "")?.id ?? ""),
  );
  const selected = purchase.selectedVariant(product.variants, variantId);
  const [quantity, setQuantity] = useState(1);
  const [pending, setPending] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const router = useRouter();
  const [message, setMessage] = useState<StatusMessageState | null>(null);
  const {
    addItem,
    cart,
    openCart,
    pendingItemIds,
    removeItem,
    updateQuantity,
  } = useCart();

  if (!selected)
    return <OutOfStock productId={product.id} />;

  const variant = selected;
  const inCartItem = cart?.items.find((item) => item.variant.id === variant.id);
  const inCartQuantity = inCartItem?.quantity ?? 0;
  const isInCart = inCartQuantity > 0;
  const isItemPending = pendingItemIds.has(variant.id);
  const isSoldOut = purchase.isSoldOut(variant);
  const max = purchase.maxQuantity(variant);
  // A sold-out variant has nothing to count, so its price is that of one piece.
  const currentQuantity = isInCart && !isSoldOut ? inCartQuantity : quantity;
  // The total comes from the same quote as the unit price, so the two agree at every moment.
  const { baseUnitPrice, effectiveUnitPrice, lineTotal, pricingSource } =
    purchase.variantQuote(variant, currentQuantity, now);
  const price = { baseUnitPrice, pricingSource, unitPrice: effectiveUnitPrice };
  const saleEndsAt = purchase.saleEnd(variant, now);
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
    });
    report(outcome, "محصول با موفقیت به سبد خرید افزوده شد.");
    if (outcome.ok) track({ amount: lineTotal, name: "add-to-cart", productId: product.id, quantity });
    setPending(false);
  }

  /** Loads the page again with the purchase block. The focus waits on the section, because the pressed button goes away. */
  function showStock() {
    sectionRef.current?.focus();
    router.refresh();
  }

  return (
    // The reading order follows how the price is set (owner decision 2026-12-08): first the
    // quantity tier that fixes the unit price, then the model, then one block with the unit price
    // and the total beside the stepper and the add button.
    <section ref={sectionRef} aria-label="انتخاب مدل و خرید" className="grid gap-6 outline-none" tabIndex={-1}>
      <TierRuler
        max={max}
        onQuantityChange={(next) => void applyQuantity(next)}
        quantity={currentQuantity}
        stops={purchase.priceStops(variant, now)}
      />

      <VariantSelector
        cartQuantities={cartQuantities}
        onSelect={(id) => {
          setVariantId(id);
          setQuantity(1);
          setMessage(null);
        }}
        now={now}
        selected={variant}
        variants={purchase.offeredVariants(product.variants)}
      />

      <div className="grid gap-4">
        {isSoldOut ? (
          <SoldOutVariant
            offersAlert={product.stockAlertsOffered}
            onInStock={showStock}
            price={price}
            productId={product.id}
            saleEndsAt={saleEndsAt}
            variantId={variant.id}
          />
        ) : (
          <PurchaseSummary
            currentQuantity={currentQuantity}
            inCartQuantity={inCartQuantity}
            isItemPending={isItemPending}
            lineTotal={lineTotal}
            max={max}
            onOpenCart={openCart}
            onQuantityChange={changeQuantity}
            onRemove={() => void removeFromCart()}
            price={price}
            saleEndsAt={saleEndsAt}
            variant={variant}
          >
            <ProductActions
              isAdding={pending}
              mode={isInCart ? "in-cart" : "add"}
              onAdd={() => void addToCart()}
              productId={product.id}
              purchaseMessage={
                message ? (
                  <StatusMessage tone={message.tone}>
                    {message.text}
                  </StatusMessage>
                ) : null
              }
            />
          </PurchaseSummary>
        )}

        <PurchaseNotes notes={notes} />
      </div>

      {isSoldOut ? null : (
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
      )}
    </section>
  );
}
