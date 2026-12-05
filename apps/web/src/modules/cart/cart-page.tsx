"use client";

import { Button, Chip, Skeleton } from "@heroui/react";
import { AltArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { TrashBinTrash as TrashIcon } from "@solar-icons/react-perf/category/ui/Linear";
import Link from "next/link";
import { useState } from "react";

import { api, readableApiError } from "@/shared/lib/api.client";
import { formatNumber } from "@/shared/lib/format";
import { loginRedirect } from "@/shared/lib/login-redirect";
import { Breadcrumbs } from "@/shared/ui/breadcrumbs";

import { CartClearDialog } from "./cart-clear-dialog";
import { CartEmptyState } from "./cart-empty-state";
import { CartItemRow } from "./cart-item-row";
import { CartOrderSummary } from "./cart-order-summary";
import { useCart } from "./cart-provider";

type Quote = Awaited<ReturnType<typeof api.cart.quote>>;

export function CartPage({ initial }: { initial: { isAuthenticated: boolean } }) {
  const {
    cart,
    clearCart,
    error,
    flushPendingUpdates,
    isEmpty,
    isLoading,
    itemCount,
    pendingItemIds,
    refreshCart,
    removeItem,
    status,
    updateQuantity,
  } = useCart();

  const [quote, setQuote] = useState<Quote | null>(null);
  const [discountCode, setDiscountCode] = useState("");
  const [discountPending, setDiscountPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isClearDialogOpen, setIsClearDialogOpen] = useState(false);

  async function applyDiscount(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDiscountPending(true);
    try {
      const result = await api.cart.quote({
        ...(discountCode.trim() ? { discountCode: discountCode.trim() } : {}),
      });
      setQuote(result);
      setMessage(
        result.discountResult.status === "applied"
          ? "کد تخفیف با موفقیت اعمال شد."
          : result.discountResult.status === "rejected"
            ? "این کد تخفیف برای سبد فعلی قابل استفاده نیست."
            : null,
      );
    } catch (error) {
      setMessage(readableApiError(error));
    } finally {
      setDiscountPending(false);
    }
  }

  async function handleClearCart() {
    try {
      await clearCart();
      setIsClearDialogOpen(false);
    } catch (error) {
      setMessage(readableApiError(error));
    }
  }

  if (isLoading) {
    return (
      <div className="site-container page-state-min-height pt-header-clear pb-section">
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          <div className="lg:col-span-8 flex flex-col gap-4">
            <Skeleton className="h-32 rounded-card" />
            <Skeleton className="h-32 rounded-card" />
          </div>
          <div className="lg:col-span-4">
            <Skeleton className="h-96 rounded-card" />
          </div>
        </div>
      </div>
    );
  }

  // A cart that never loaded is an error, not an empty cart.
  if (status === "error") {
    return (
      <div className="site-container flex page-state-min-height flex-col items-center justify-center gap-4 pt-header-clear pb-section text-center">
        <p className="type-body font-semibold text-danger" role="alert">{error ?? "سبد خرید بارگذاری نشد."}</p>
        <Button onPress={() => void refreshCart()} variant="secondary">تلاش دوباره</Button>
      </div>
    );
  }

  if (isEmpty || !cart) {
    return <CartEmptyState />;
  }

  const finalSubtotal = quote?.discountedSubtotal ?? cart.subtotal;
  const isClearingAll = pendingItemIds.has("all");
  const checkoutHref = initial.isAuthenticated ? "/checkout" : loginRedirect("/checkout");

  return (
    <div className="bg-background-secondary page-state-min-height pt-header-clear pb-section">
      <div className="site-container">
        {/* Navigation Breadcrumbs */}
        <Breadcrumbs
          className="mb-6"
          items={[
            { label: "خانه", href: "/" },
            { label: "فروشگاه", href: "/shop" },
            { label: "سبد خرید" },
          ]}
        />

        {/* Page Header */}
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className="type-page-title text-foreground">
              سبد خرید شما
            </h1>
            <Chip color="accent" size="sm" variant="soft">
              {formatNumber(itemCount)} قلم کالا
            </Chip>
          </div>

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
        </header>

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
                      isPending={isItemPending}
                      item={item}
                      onRemoveItem={(itemId, variantId) =>
                        removeItem(itemId, variantId)
                      }
                      onUpdateQuantity={(variantId, quantity, itemId) =>
                        updateQuantity(variantId, quantity, itemId)
                      }
                    />
                  </li>
                );
              })}
            </ul>

            <div className="pt-2">
              <Link
                className="inline-flex items-center gap-2 type-body font-semibold text-accent hover:underline"
                href="/shop"
              >
                <ArrowLeftIcon className="size-4 rotate-180" />
                <span>ادامه خرید و مشاهده سایر کالاها</span>
              </Link>
            </div>
          </div>

          {/* Sticky Order Summary Column (4 Columns) */}
          <div className="lg:col-span-4">
            <CartOrderSummary
              applyDiscount={applyDiscount}
              checkoutHref={checkoutHref}
              discountCode={discountCode}
              discountPending={discountPending}
              finalSubtotal={finalSubtotal}
              flushPendingUpdates={flushPendingUpdates}
              message={message}
              quote={quote}
              setDiscountCode={setDiscountCode}
              subtotal={cart.subtotal}
              totalQuantity={itemCount}
            />
          </div>
        </div>
      </div>

      {/* Confirmation Dialog for Safe Cart Clearing */}
      <CartClearDialog
        isOpen={isClearDialogOpen}
        isPending={isClearingAll}
        onConfirm={handleClearCart}
        onOpenChange={setIsClearDialogOpen}
      />
    </div>
  );
}
