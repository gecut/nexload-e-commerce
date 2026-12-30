"use client";

import { CheckCircle } from "@solar-icons/react-perf/category/ui/Linear";
import { useRef } from "react";

import { StatusMessage } from "@/shared/ui";

import type { AwaitedProduct } from "./awaited.types";

import { MobilePurchaseBar } from "./_mobile-purchase-bar.comp.client";
import { OutOfStock } from "./_out-of-stock.comp.client";
import { ProductActions } from "./_product-actions.comp.client";
import { PurchaseSummary } from "./_purchase-summary.comp.client";
import { SoldOutVariant } from "./_sold-out-variant.comp.client";
import { TierRuler } from "./_tier-ruler.comp.client";
import { VariantSelector } from "./_variant-selector.comp.client";
import { useProductPurchase } from "./product-purchase.feature.client";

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
  const sectionRef = useRef<HTMLElement>(null);
  const purchase = useProductPurchase(product);

  if (!purchase)
    return <OutOfStock productId={product.id} />;

  const { add, cart, isSoldOut, notice, now, prices, quantity, readStock, variants } = purchase;
  const variant = variants.selected;

  /** Loads the page again with the purchase block. The focus waits on the section, because the pressed button goes away. */
  function showStock() {
    sectionRef.current?.focus();
    readStock();
  }

  return (
    // The reading order follows how the price is set (owner decision 2026-12-08): first the
    // quantity tier that fixes the unit price, then the model, then one block with the unit price
    // and the total beside the stepper and the add button.
    <section ref={sectionRef} aria-label="انتخاب مدل و خرید" className="grid gap-6 outline-none" tabIndex={-1}>
      <TierRuler
        max={quantity.max}
        onQuantityChange={(next) => void quantity.change(next)}
        quantity={quantity.value}
        stops={prices.stops}
      />

      <VariantSelector
        cartQuantities={cart.quantities}
        onSelect={variants.select}
        now={now}
        selected={variant}
        variants={variants.offered}
      />

      <div className="grid gap-4">
        {isSoldOut ? (
          <SoldOutVariant
            offersAlert={product.stockAlertsOffered}
            onInStock={showStock}
            price={prices.unit}
            productId={product.id}
            saleEndsAt={prices.saleEndsAt}
            variantId={variant.id}
          />
        ) : (
          <PurchaseSummary
            currentQuantity={quantity.value}
            inCartQuantity={cart.quantity}
            isItemPending={cart.isPending}
            lineTotal={prices.lineTotal}
            max={quantity.max}
            onOpenCart={cart.open}
            onQuantityChange={(next) => void quantity.change(next)}
            onRemove={() => void cart.remove()}
            price={prices.unit}
            saleEndsAt={prices.saleEndsAt}
            variant={variant}
          >
            <ProductActions
              isAdding={add.isPending}
              mode={cart.quantity > 0 ? "in-cart" : "add"}
              onAdd={() => void add.run()}
              productId={product.id}
              purchaseMessage={
                notice ? (
                  <StatusMessage tone={notice.tone}>
                    {notice.text}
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
          inCartQuantity={cart.quantity}
          isItemPending={cart.isPending}
          lineTotal={prices.lineTotal}
          max={quantity.max}
          onAdd={() => void add.run()}
          onQuantityChange={(next) => void quantity.change(next)}
          onRemove={() => void cart.remove()}
          pending={add.isPending}
          productTitle={product.title}
        />
      )}
    </section>
  );
}
