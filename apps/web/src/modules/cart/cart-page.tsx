"use client";

import { Button, Skeleton } from "@heroui/react";
import { AltArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { TrashBinTrash as TrashIcon } from "@solar-icons/react-perf/category/ui/Linear";
import Link from "next/link";
import { useState } from "react";
import { match } from "ts-pattern";

import { api, readableApiError } from "@/shared/lib/api.client";
import { formatNumber } from "@/shared/lib/format";
import { loginRedirect } from "@/shared/lib/login-redirect";
import { type BreadcrumbItem, Breadcrumbs } from "@/shared/ui/breadcrumbs";
import { PageHeader } from "@/shared/ui/page-header";

import {
  type CartDiscount,
  cartQuoteKey,
  currentDiscount,
  discountFromError,
  discountFromQuote,
} from "./_cart-discount";
import { CartLoadError } from "./_cart-load-error";
import { useCartRowErrors } from "./_cart-row-errors";
import { cartView } from "./_cart-view";
import { CartClearDialog } from "./cart-clear-dialog";
import { CartEmptyState, type CartEmptyStateProps } from "./cart-empty-state";
import { CartItemRow } from "./cart-item-row";
import { CartOrderSummary } from "./cart-order-summary";
import { useCart } from "./cart-provider";

const cartTitle = "سبد خرید شما";
const cartBreadcrumbs: BreadcrumbItem[] = [
  { label: "خانه", href: "/" },
  { label: "فروشگاه", href: "/shop" },
  { label: "سبد خرید" },
];

export type CartPageProps = {
  categories: CartEmptyStateProps["categories"];
  initial: { isAuthenticated: boolean };
};

export function CartPage({ categories, initial }: CartPageProps) {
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

  async function applyDiscount(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!cart) return;
    // The quote belongs to the cart as it is now; a later change of quantities drops it.
    const cartKey = cartQuoteKey(cart);
    const code = discountCode.trim();
    setDiscountPending(true);
    try {
      const result = await api.cart.quote({
        ...(code ? { discountCode: code } : {}),
      });
      setDiscount(discountFromQuote(code, result, cartKey));
    } catch (error) {
      setDiscount(discountFromError(readableApiError(error), cartKey));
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

  const view = cartView(status, cart?.items.length ?? 0);

  if (view === "loading") {
    return (
      <div className="bg-background-secondary page-state-min-height pt-header-clear pb-section">
        {/* Mirrors the loaded page (breadcrumbs, header, grid) so the title does not shift in. */}
        <div className="site-container">
          <Breadcrumbs className="mb-6" items={cartBreadcrumbs} />
          <header className="mb-8">
            <Skeleton className="h-5 w-24 rounded-control" />
            <h1 className="type-page-title text-balance mt-1">{cartTitle}</h1>
          </header>
          <div className="grid items-start gap-block lg:grid-cols-12">
            <div className="lg:col-span-8 flex flex-col gap-4">
              <Skeleton className="h-32 rounded-card" />
              <Skeleton className="h-32 rounded-card" />
            </div>
            <div className="lg:col-span-4">
              <Skeleton className="h-96 rounded-card" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (view === "error") {
    return (
      <CartLoadError
        className="site-container flex page-state-min-height flex-col items-center justify-center gap-4 pt-header-clear pb-section text-center"
        onRetry={() => void refreshCart()}
      />
    );
  }

  if (view === "empty" || !cart) {
    return <CartEmptyState categories={categories} />;
  }

  const shownDiscount = currentDiscount(discount, cartQuoteKey(cart));
  const isClearingAll = pendingItemIds.has("all");
  const checkoutHref = initial.isAuthenticated ? "/checkout" : loginRedirect("/checkout");

  return (
    <div className="bg-background-secondary page-state-min-height pt-header-clear pb-section">
      <div className="site-container">
        {/* Navigation Breadcrumbs */}
        <Breadcrumbs className="mb-6" items={cartBreadcrumbs} />

        {/* Page Header */}
        <PageHeader
          actions={
            <Button
              className="text-danger hover:bg-danger/10 hover:text-danger rounded-control type-label cursor-pointer gap-2"
              isDisabled={isClearingAll}
              onPress={() => setIsClearDialogOpen(true)}
              size="sm"
              variant="secondary"
            >
              <TrashIcon className="size-4" />
              <span>خالی کردن سبد</span>
            </Button>
          }
          className="mb-8"
          eyebrow={`${formatNumber(itemCount)} قلم کالا`}
          title={cartTitle}
        />

        {/* Main 12-Column Responsive Layout */}
        <div className="grid items-start gap-block lg:grid-cols-12">
          {/* Cart Items List Column (8 Columns) */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            <ul className="flex flex-col gap-4">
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

            <div className="pt-2">
              <Link
                className="inline-flex min-h-control-sm items-center gap-2 type-body font-semibold text-accent hover:underline"
                href="/shop"
              >
                <ArrowLeftIcon className="size-4 rotate-180" />
                <span>ادامه خرید و مشاهده سایر کالاها</span>
              </Link>
            </div>
          </div>

          {/* Sticky Order Summary Column (4 Columns): the column itself sticks, because */}
          {/* a sticky child of a column only as tall as the child never moves. */}
          <div className="lg:sticky lg:top-28 lg:col-span-4">
            <CartOrderSummary
              applyDiscount={applyDiscount}
              appliedDiscount={shownDiscount?.applied ?? null}
              checkoutHref={checkoutHref}
              discountCode={discountCode}
              discountPending={discountPending}
              feedback={shownDiscount?.feedback ?? null}
              flushPendingUpdates={flushPendingUpdates}
              setDiscountCode={setDiscountCode}
              subtotal={cart.subtotal}
              totalQuantity={itemCount}
            />
          </div>
        </div>
      </div>

      {/* Confirmation Dialog for Safe Cart Clearing */}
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
    </div>
  );
}
