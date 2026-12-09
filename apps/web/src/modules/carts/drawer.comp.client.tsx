"use client";

import { Button } from "@heroui/react";
import { ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
import { Bag } from "@solar-icons/react-perf/category/shopping/Linear";
import { CheckCircle } from "@solar-icons/react-perf/category/ui/Linear";
import { UserCircle } from "@solar-icons/react-perf/category/users/Linear";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { formatNumber } from "@/shared/lib";
import { fetchCurrentUser, useAccountGate } from "@/shared/lib/client";
import { DrawerSheet, EmptyState, LinkButton, Money } from "@/shared/ui";

import { CartDrawerLine } from "./_drawer-line.comp";
import { CartLoadError } from "./_load-error.comp";
import { useCartRowErrors } from "./_row-errors.hook";
import { cartView } from "./_view.util";
import { useCart } from "./cart.provider.client";

export function CartDrawer() {
  const {
    cart,
    cartFinalFocus,
    closeCart,
    flushPendingUpdates,
    isOpen,
    itemCount,
    pendingItemIds,
    refreshCart,
    removeItem,
    status,
    updateQuantity,
  } = useCart();
  const view = cartView(status, cart?.items.length ?? 0);
  const rows = useCartRowErrors();

  const router = useRouter();
  const openAccountGate = useAccountGate();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    fetchCurrentUser()
      .then(() => {
        if (active) setIsAuthenticated(true);
      })
      .catch(() => {
        if (active) setIsAuthenticated(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen]);

  async function handleProceedToCheckout() {
    await flushPendingUpdates();
    closeCart({ isNavigating: true });
    let authed = isAuthenticated;

    if (authed === null) {
      try {
        await fetchCurrentUser();
        authed = true;
      } catch {
        authed = false;
      }
    }
    if (authed) {
      router.push("/checkout");

      return;
    }
    // The drawer is already closed, so the gate never stacks on it; sign-in there leads on to the checkout.
    openAccountGate({ onSignedIn: () => router.push("/checkout"), reason: "checkout" });
  }

  const title = "سبد خرید";
  const description =
    itemCount > 0 ? `${formatNumber(itemCount)} کالا در سبد شما` : undefined;

  const footer =
    view !== "items" ? null : (
      <div className="grid gap-3.5">
        <div className="type-body flex items-center justify-between">
          <span className="text-muted font-semibold">مبلغ کل کالاها:</span>
          <span className="text-foreground type-body font-semibold">
            <Money amount={cart?.subtotal ?? 0} />
          </span>
        </div>
        <div className="flex flex-col gap-2 pt-1">
          <Button
            className="type-body flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 font-semibold"
            onPress={handleProceedToCheckout}
            variant="primary"
          >
            {isAuthenticated === false ? (
              <UserCircle className="size-4 shrink-0" />
            ) : (
              <CheckCircle className="size-4 shrink-0" />
            )}
            <span>
              {isAuthenticated === false ? "ورود و تکمیل خرید" : "تکمیل خرید"}
            </span>
            <ArrowLeft className="ms-auto size-4 shrink-0" />
          </Button>
          <LinkButton
            className="w-full"
            href="/cart"
            onClick={() => closeCart({ isNavigating: true })}
            size="lg"
            variant="secondary"
          >
            <Bag className="size-4 shrink-0" />
            <span>مشاهده کامل سبد</span>
            <ArrowLeft className="ms-auto size-4 shrink-0" />
          </LinkButton>
        </div>
      </div>
    );

  return (
    <DrawerSheet
      // Open at the taller snap point: at the half point the header and the
      // checkout footer leave room for less than one cart line.
      defaultSnapPoint={0.8}
      description={description}
      finalFocus={cartFinalFocus}
      footer={footer}
      onOpenChange={(open) => {
        if (!open) closeCart();
      }}
      open={isOpen}
      title={title}
    >
      <div className="min-h-48 px-1 py-2">
        {view === "loading" ? (
          <div className="grid gap-3">
            <div className="bg-overlay rounded-card h-20 motion-safe:animate-pulse" />
            <div className="bg-overlay rounded-card h-20 motion-safe:animate-pulse" />
          </div>
        ) : view === "error" ? (
          <CartLoadError
            className="grid justify-items-center gap-4 py-10 text-center"
            onRetry={() => void refreshCart()}
          />
        ) : view === "empty" ? (
          <EmptyState
            action={
              <LinkButton
                href="/shop"
                onClick={() => closeCart({ isNavigating: true })}
              >
                <span>رفتن به فروشگاه</span>
                <ArrowLeft className="size-4 shrink-0" />
              </LinkButton>
            }
            className="bg-transparent py-10"
            description="محصولات فروشگاه را بررسی کنید و مدل دلخواه خود را اضافه کنید."
            icon={<Bag className="size-8" />}
            title="سبد خرید شما خالی است"
            titleAs="h3"
          />
        ) : (
          <ul className="grid gap-1">
            {cart?.items.map((item) => {
              const isItemPending =
                pendingItemIds.has(item.variant.id) ||
                pendingItemIds.has(item.id);
              const rowError = rows.errorOf(item.id);

              return (
                <CartDrawerLine
                  key={String(item.id)}
                  isPending={isItemPending}
                  item={item}
                  onNavigate={() => closeCart({ isNavigating: true })}
                  onQuantityChange={(next) =>
                    void rows.track(
                      item.id,
                      updateQuantity(item.variant.id, next, item.id),
                    )
                  }
                  onRemove={() =>
                    void rows.track(
                      item.id,
                      removeItem(item.id, item.variant.id),
                    )
                  }
                  rowError={rowError}
                />
              );
            })}
          </ul>
        )}
      </div>
    </DrawerSheet>
  );
}
