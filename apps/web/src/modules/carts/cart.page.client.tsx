"use client";

import { Skeleton } from "@heroui/react";
import { ArrowRight } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { match } from "ts-pattern";

import { formatNumber, loginRedirect } from "@/shared/lib";
import { browserApi, readableApiError, useAccountGate } from "@/shared/lib/client";
import { LatePart, TextButton } from "@/shared/ui";

import { CartCheckoutBar } from "./_checkout-bar.comp.client";
import {
  type CartDiscount,
  cartQuoteKey,
  currentCartDiscount,
  requestCartDiscount,
} from "./_discount.service";
import { CartLoadError } from "./_load-error.comp";
import { useCartRowErrors } from "./_row-errors.hook";
import { cartSavings } from "./_savings.util";
import { cartView } from "./_view.util";
import { useCart } from "./cart.provider.client";
import { CartEmptyState, type CartEmptyStateProps } from "./empty-state.comp";
import { CartItemRow } from "./item-row.comp.client";
import { CartOrderSummary } from "./order-summary.comp.client";

// Closed when the page opens, so it comes after the page or with the first opening.
const loadClearDialog = () => import("./clear-dialog.comp.client").then((module) => module.CartClearDialog);

const cartTitle = "سبد خرید";
const titleClass = "type-section-title lg:type-page-title text-foreground";

export type CartPageProps = {
  categories: CartEmptyStateProps["categories"];
  /** `isEmpty`: the visitor has no cart cookie, so the empty cart is known before any script runs. */
  initial: { isAuthenticated: boolean; isEmpty: boolean };
  /** Store-wide purchase terms from the CMS, shown under the checkout action. */
  notes: readonly string[];
};

/**
 * The cart page, flat like the product page: a title with one muted line, the lines on white
 * beside a soft summary panel that sticks on large screens, and a sticky bar below them.
 */
export function CartPage({ categories, initial, notes }: CartPageProps) {
  const {
    cart,
    clearCart,
    flushPendingUpdates,
    itemCount,
    pendingItemIds,
    refreshCart,
    removeItem,
    status,
    updateQuantity,
  } = useCart();

  const [discount, setDiscount] = useState<CartDiscount | null>(null);
  const [discountCode, setDiscountCode] = useState("");
  const [discountPending, setDiscountPending] = useState(false);
  const [isClearDialogOpen, setIsClearDialogOpen] = useState(false);
  const [clearError, setClearError] = useState<string | null>(null);
  const rows = useCartRowErrors();
  const router = useRouter();
  const openAccountGate = useAccountGate();

  async function applyDiscount(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!cart) return;
    const code = discountCode.trim();
    setDiscountPending(true);
    try {
      setDiscount(
        await requestCartDiscount(code, cartQuoteKey(cart), {
          flushPendingUpdates,
          quote: (value) =>
            browserApi.cart.quote(value ? { discountCode: value } : {}),
          readableError: readableApiError,
        }),
      );
    } finally {
      setDiscountPending(false);
    }
  }

  async function handleClearCart() {
    match(await clearCart())
      .with({ ok: true }, () => {
        setClearError(null);
        setIsClearDialogOpen(false);
      })
      .with({ ok: false }, ({ message }) => setClearError(message))
      .exhaustive();
  }

  const view = status === "idle" && initial.isEmpty ? "empty" : cartView(status, cart?.items.length ?? 0);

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
        onRetry={() => void refreshCart()}
      />
    );
  }

  if (view === "empty" || !cart) {
    return <CartEmptyState categories={categories} />;
  }

  const shownDiscount = currentCartDiscount(discount, cartQuoteKey(cart));
  const isClearingAll = pendingItemIds.has("all");
  const checkoutHref = initial.isAuthenticated
    ? "/checkout"
    : loginRedirect("/checkout");

  // A guest signs in inside the account gate, then goes on to the checkout with the cart flushed.
  function guestCheckout() {
    openAccountGate({
      onSignedIn: () => {
        void flushPendingUpdates().then(() => router.push("/checkout"));
      },
      reason: "checkout",
    });
  }
  const payable = shownDiscount?.applied?.discountedSubtotal ?? cart.subtotal;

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
              isDisabled={isClearingAll}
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
              {cart.items.map((item) => {
                const isItemPending =
                  pendingItemIds.has(item.variant.id) ||
                  pendingItemIds.has(item.id);

                return (
                  <li key={String(item.id)}>
                    <CartItemRow
                      error={rows.errorOf(item.id)}
                      isPending={isItemPending}
                      item={item}
                      onRemoveItem={(itemId, variantId) =>
                        void rows.track(itemId, removeItem(itemId, variantId))
                      }
                      onUpdateQuantity={(variantId, quantity, itemId) =>
                        void rows.track(
                          item.id,
                          updateQuantity(variantId, quantity, itemId),
                        )
                      }
                    />
                  </li>
                );
              })}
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
              applyDiscount={applyDiscount}
              appliedDiscount={shownDiscount?.applied ?? null}
              checkoutHref={checkoutHref}
              discountCode={discountCode}
              discountPending={discountPending}
              feedback={shownDiscount?.feedback ?? null}
              flushPendingUpdates={flushPendingUpdates}
              notes={notes}
              onSignInCheckout={guestCheckout}
              savings={cartSavings(cart.items)}
              setDiscountCode={setDiscountCode}
              subtotal={cart.subtotal}
              totalQuantity={itemCount}
            />
          </div>
        </div>
      </div>

      <CartCheckoutBar
        checkoutHref={checkoutHref}
        flushPendingUpdates={flushPendingUpdates}
        onSignInCheckout={guestCheckout}
        payable={payable}
      />

      {/* Confirmation Dialog for Safe Cart Clearing */}
      <LatePart isOpen={isClearDialogOpen} load={loadClearDialog} onUnavailable={() => setIsClearDialogOpen(false)}>
        {(CartClearDialog) => (
          <CartClearDialog
            error={clearError}
            isOpen={isClearDialogOpen}
            isPending={isClearingAll}
            onConfirm={handleClearCart}
            onOpenChange={(isOpen) => {
              setClearError(null);
              setIsClearDialogOpen(isOpen);
            }}
          />
        )}
      </LatePart>
    </div>
  );
}
