"use client";

import { Skeleton } from "@heroui/react";
import { ArrowRight } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";
import { useState } from "react";

import { formatNumber } from "@/shared/lib";
import { LatePart, TextButton } from "@/shared/ui";

import { CartCheckoutBar } from "./_checkout-bar.comp.client";
import { CartLoadError } from "./_load-error.comp";
import { type CartPageInitial, useCartPage } from "./cart.feature.client";
import { CartEmptyState, type CartEmptyStateProps } from "./empty-state.comp";
import { CartItemRow } from "./item-row.comp.client";
import { CartOrderSummary } from "./order-summary.comp.client";

// Closed when the page opens, so it comes after the page or with the first opening.
const loadClearDialog = () => import("./clear-dialog.comp.client").then((module) => module.CartClearDialog);

const cartTitle = "سبد خرید";
const titleClass = "type-section-title lg:type-page-title text-foreground";

export type CartPageProps = {
  categories: CartEmptyStateProps["categories"];
  initial: CartPageInitial;
  /** Store-wide purchase terms from the CMS, shown under the checkout action. */
  notes: readonly string[];
};

/**
 * The cart page, flat like the product page: a title with one muted line, the lines on white
 * beside a soft summary panel that sticks on large screens, and a sticky bar below them.
 */
export function CartPage({ categories, initial, notes }: CartPageProps) {
  const { amounts, cart, checkout, clear, discount, itemCount, lines, reload, view } = useCartPage(initial);
  const [isClearDialogOpen, setIsClearDialogOpen] = useState(false);

  async function handleClearCart() {
    if (await clear.run()) setIsClearDialogOpen(false);
  }

  if (view === "loading") {
    return (
      <div className="page-loading-min-height pt-header-clear pb-section">
        {/* Mirrors the loaded page (title, lines, summary) so nothing shifts when the cart arrives. */}
        <div className="site-container">
          <header className="mb-8 grid gap-1">
            <h1 className={titleClass}>{cartTitle}</h1>
            <Skeleton className="rounded-soft-sm h-5 w-40" />
          </header>
          <div className="gap-block grid items-start lg:grid-cols-12">
            <div className="grid gap-8 lg:col-span-8">
              {[0, 1].map((index) => (
                <div
                  key={index}
                  className="grid grid-cols-[5.5rem_1fr] gap-x-4 sm:grid-cols-[7rem_1fr] sm:gap-x-5"
                >
                  <Skeleton className="rounded-card aspect-square" />
                  <div className="grid content-start gap-2">
                    <Skeleton className="rounded-soft-sm h-6 w-3/4" />
                    <Skeleton className="rounded-soft-sm h-4 w-1/2" />
                    <Skeleton className="rounded-soft mt-3 h-11 w-36" />
                  </div>
                </div>
              ))}
            </div>
            <div className="lg:col-span-4">
              <Skeleton className="rounded-surface h-96" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (view === "error") {
    return (
      <CartLoadError
        className="site-container page-loading-min-height pt-header-clear pb-section flex flex-col items-center justify-center gap-4 text-center"
        onRetry={() => void reload()}
      />
    );
  }

  if (view === "empty" || !cart) {
    return <CartEmptyState categories={categories} />;
  }

  return (
    <div className="page-loading-min-height pt-header-clear pb-section">
      <div className="site-container">
        <header className="mb-8 grid gap-1">
          <h1 className={titleClass}>{cartTitle}</h1>
          <p className="text-muted type-caption flex flex-wrap items-center gap-x-2">
            <span>
              {formatNumber(cart.items.length)} کالا، {formatNumber(itemCount)}{" "}
              عدد
            </span>
            <span aria-hidden="true">·</span>
            <TextButton
              className="pointer-fine:hover:text-danger min-h-control-sm duration-fast ease-standard inline-flex cursor-pointer items-center transition-colors"
              isDisabled={clear.isPending}
              onPress={() => setIsClearDialogOpen(true)}
              type="button"
            >
              خالی کردن سبد
            </TextButton>
          </p>
        </header>

        <div className="gap-block grid items-start lg:grid-cols-12">
          <div className="grid gap-6 lg:col-span-8">
            {/* Flat language: space separates the lines, not cards or hairlines. */}
            <ul aria-label="کالاهای سبد" className="grid gap-8">
              {lines.map(({ discountText, error, isPending, item, nextTier, normalUnitPrice, remove, setQuantity }) => (
                <li key={String(item.id)}>
                  <CartItemRow
                    discountText={discountText}
                    error={error}
                    isPending={isPending}
                    item={item}
                    nextTier={nextTier}
                    normalUnitPrice={normalUnitPrice}
                    onQuantityChange={setQuantity}
                    onRemove={remove}
                  />
                </li>
              ))}
            </ul>

            <Link
              className="text-muted pointer-fine:hover:text-foreground type-caption min-h-control-sm duration-fast ease-standard inline-flex items-center gap-1.5 justify-self-start font-semibold transition-colors"
              href="/shop"
            >
              <ArrowRight aria-hidden="true" className="size-4" />
              <span>ادامه خرید در فروشگاه</span>
            </Link>
          </div>

          {/* The column itself sticks: a sticky child of a column only as tall as the child never moves. */}
          <div className="lg:sticky lg:top-header-sticky lg:col-span-4">
            <CartOrderSummary
              amounts={amounts}
              checkout={checkout}
              discount={discount}
              notes={notes}
              totalQuantity={itemCount}
            />
          </div>
        </div>
      </div>

      <CartCheckoutBar checkout={checkout} payable={amounts.payable} />

      {/* Confirmation Dialog for Safe Cart Clearing */}
      <LatePart isOpen={isClearDialogOpen} load={loadClearDialog} onUnavailable={() => setIsClearDialogOpen(false)}>
        {(CartClearDialog) => (
          <CartClearDialog
            error={clear.error}
            isOpen={isClearDialogOpen}
            isPending={clear.isPending}
            onConfirm={handleClearCart}
            onOpenChange={(isOpen) => {
              clear.dismissError();
              setIsClearDialogOpen(isOpen);
            }}
          />
        )}
      </LatePart>
    </div>
  );
}
