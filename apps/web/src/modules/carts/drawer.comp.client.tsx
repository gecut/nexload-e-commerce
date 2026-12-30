"use client";

import { Button } from "@heroui/react";
import { ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
import { Bag } from "@solar-icons/react-perf/category/shopping/Linear";
import { CheckCircle } from "@solar-icons/react-perf/category/ui/Linear";
import { UserCircle } from "@solar-icons/react-perf/category/users/Linear";

import { formatNumber } from "@/shared/lib";
import { DrawerSheet, EmptyState, LinkButton, Money } from "@/shared/ui";

import { CartDrawerLine } from "./_drawer-line.comp";
import { CartLoadError } from "./_load-error.comp";
import { useCartDrawer } from "./drawer.feature.client";

export type CartDrawerProps = {
  closeCart: (options?: { isNavigating?: boolean }) => void;
  finalFocus: () => HTMLElement | true;
  isOpen: boolean;
};

export function CartDrawer({ closeCart, finalFocus, isOpen }: CartDrawerProps) {
  const { checkout, itemCount, lines, reload, subtotal, view } = useCartDrawer({
    isOpen,
    onLeave: () => closeCart({ isNavigating: true }),
  });

  const title = "سبد خرید";
  const description =
    itemCount > 0 ? `${formatNumber(itemCount)} کالا در سبد شما` : undefined;

  const footer =
    view !== "items" ? null : (
      <div className="grid gap-3.5">
        <div className="type-body flex items-center justify-between">
          <span className="text-muted font-semibold">مبلغ کل کالاها:</span>
          <span className="text-foreground type-body font-semibold">
            <Money amount={subtotal} />
          </span>
        </div>
        <div className="flex flex-col gap-2 pt-1">
          <Button
            className="type-body flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 font-semibold"
            onPress={checkout.run}
            variant="primary"
          >
            {checkout.isGuest ? (
              <UserCircle className="size-4 shrink-0" />
            ) : (
              <CheckCircle className="size-4 shrink-0" />
            )}
            <span>
              {checkout.isGuest ? "ورود و تکمیل خرید" : "تکمیل خرید"}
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
      finalFocus={finalFocus}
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
            onRetry={() => void reload()}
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
            {lines.map(({ error, isPending, item, nextTier, remove, setQuantity }) => (
              <CartDrawerLine
                key={String(item.id)}
                isPending={isPending}
                item={item}
                nextTier={nextTier}
                onNavigate={() => closeCart({ isNavigating: true })}
                onQuantityChange={setQuantity}
                onRemove={remove}
                rowError={error}
              />
            ))}
          </ul>
        )}
      </div>
    </DrawerSheet>
  );
}
