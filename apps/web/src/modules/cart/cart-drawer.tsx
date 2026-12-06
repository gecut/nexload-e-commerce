"use client";

import { Button } from "@heroui/react";
import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { Bag as BagIcon } from "@solar-icons/react-perf/category/shopping/Linear";
import {
  CheckCircle as CheckIcon,
  TrashBinTrash as TrashIcon,
} from "@solar-icons/react-perf/category/ui/Linear";
import { UserCircle as UserIcon } from "@solar-icons/react-perf/category/users/Linear";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { api } from "@/shared/lib/api.client";
import { formatNumber } from "@/shared/lib/format";
import { loginRedirect } from "@/shared/lib/login-redirect";
import { CdnImage } from "@/shared/ui/cdn-image";
import { CodeText } from "@/shared/ui/code-text";
import { DrawerSheet } from "@/shared/ui/drawer";
import { EmptyState } from "@/shared/ui/empty-state";
import { LinkButton } from "@/shared/ui/link-button";
import { Money } from "@/shared/ui/money";
import { QuantityStepper } from "@/shared/ui/quantity-stepper";
import { StatusRegion } from "@/shared/ui/status-region";

import { CartLoadError } from "./_cart-load-error";
import { useCartRowErrors } from "./_cart-row-errors";
import { cartView } from "./_cart-view";
import { useCart } from "./cart-provider";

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
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    api.auth
      .me({})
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
        await api.auth.me({});
        authed = true;
      } catch {
        authed = false;
      }
    }
    const target = authed ? "/checkout" : loginRedirect("/checkout");
    router.push(target);
  }

  const title = "سبد خرید";
  const description =
    itemCount > 0 ? `${formatNumber(itemCount)} کالا در سبد شما` : undefined;

  const footer = view !== "items" ? null : (
    <div className="grid gap-3.5">
      <div className="flex items-center justify-between type-body">
        <span className="text-muted font-semibold">مبلغ کل کالاها:</span>
        <span className="text-foreground type-body font-semibold">
          <Money amount={cart?.subtotal ?? 0} />
        </span>
      </div>
      <div className="flex flex-col gap-2 pt-1">
        <Button
          className="w-full min-h-12 type-body font-semibold cursor-pointer shadow-surface flex items-center justify-center gap-2"
          onPress={handleProceedToCheckout}
          variant="primary"
        >
          {isAuthenticated === false ? (
            <UserIcon className="size-4 shrink-0" />
          ) : (
            <CheckIcon className="size-4 shrink-0" />
          )}
          <span>
            {isAuthenticated === false ? "ورود و تکمیل خرید" : "تکمیل خرید"}
          </span>
          <ArrowLeftIcon className="size-4 shrink-0 ms-auto" />
        </Button>
        <LinkButton
          className="w-full"
          href="/cart"
          onClick={() => closeCart({ isNavigating: true })}
          size="lg"
          variant="secondary"
        >
          <BagIcon className="size-4 shrink-0" />
          <span>مشاهده کامل سبد</span>
          <ArrowLeftIcon className="size-4 shrink-0 ms-auto" />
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
            <div className="bg-overlay h-20 motion-safe:animate-pulse rounded-card" />
            <div className="bg-overlay h-20 motion-safe:animate-pulse rounded-card" />
          </div>
        ) : view === "error" ? (
          <CartLoadError
            className="grid justify-items-center gap-4 py-10 text-center"
            onRetry={() => void refreshCart()}
          />
        ) : view === "empty" ? (
          <EmptyState
            action={
              <LinkButton href="/shop" onClick={() => closeCart({ isNavigating: true })}>
                <span>رفتن به فروشگاه</span>
                <ArrowLeftIcon className="size-4 shrink-0" />
              </LinkButton>
            }
            className="border-none bg-transparent py-10"
            description="محصولات فروشگاه را بررسی کنید و مدل دلخواه خود را اضافه کنید."
            icon={<BagIcon className="size-8" />}
            title="سبد خرید شما خالی است"
            titleAs="h3"
          />
        ) : (
          <ul className="divide-border/60 grid divide-y">
            {cart?.items.map((item) => {
              const isItemPending =
                pendingItemIds.has(item.variant.id) ||
                pendingItemIds.has(item.id);
              const rowError = rows.errorOf(item.id);

              return (
                <li
                  key={String(item.id)}
                  className={`grid grid-cols-[4.5rem_1fr] items-center gap-3 py-3 transition-opacity ${
                    isItemPending ? "opacity-60" : ""
                  }`}
                >
                  <Link
                    className="bg-overlay/60 border-border/40 relative aspect-square size-18 shrink-0 overflow-hidden rounded-control border block group"
                    href={`/shop/${item.product.slug}`}
                    onClick={() => closeCart({ isNavigating: true })}
                  >
                    <CdnImage
                      alt={item.product.image?.alt ?? item.product.title}
                      className="object-contain p-1.5 transition-transform duration-base motion-safe:group-hover:scale-105"
                      fallbackType="product"
                      fill
                      media={item.product.image}
                      sizes="72px"
                      variant="thumbnail"
                    />
                  </Link>

                  <div className="min-w-0">
                    <div className="flex items-center justify-between gap-inline">
                      <Link
                        className="hover:text-accent min-h-control-sm flex min-w-0 items-center type-label"
                        href={`/shop/${item.product.slug}`}
                        onClick={() => closeCart({ isNavigating: true })}
                      >
                        <span className="truncate">{item.product.title}</span>
                      </Link>
                      <Button
                        aria-label="حذف از سبد"
                        className="text-muted hover:text-danger grid size-control-sm min-w-control-sm shrink-0 place-items-center transition-colors hover:bg-transparent disabled:opacity-30 cursor-pointer"
                        data-base-ui-swipe-ignore
                        isDisabled={isItemPending}
                        onPress={() => void rows.track(item.id, removeItem(item.id, item.variant.id))}
                        type="button"
                        isIconOnly
                        variant="ghost"
                      >
                        <TrashIcon className="size-4" />
                      </Button>
                    </div>

                    <p className="text-muted mt-0.5 type-caption">
                      {item.variant.title}
                      {item.variant.sku ? (
                        <>
                          {" · "}
                          <CodeText>{item.variant.sku}</CodeText>
                        </>
                      ) : null}
                    </p>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="type-label">
                        <Money amount={item.lineTotal} />
                      </span>

                      <div data-base-ui-swipe-ignore>
                        <QuantityStepper
                          isDisabled={isItemPending}
                          label={`تعداد ${item.product.title}`}
                          onChange={(next) =>
                            void rows.track(item.id, updateQuantity(item.variant.id, next, item.id))
                          }
                          onRemove={() => void rows.track(item.id, removeItem(item.id, item.variant.id))}
                          value={item.quantity}
                        />
                      </div>
                    </div>

                    {item.nextTier ? (
                      <p className="text-accent mt-1 type-label">
                        با خرید {formatNumber(item.nextTier.minimumQuantity)}{" "}
                        عدد، تخفیف پلکانی فعال می‌شود.
                      </p>
                    ) : null}

                    <StatusRegion
                      className={rowError ? "mt-2" : undefined}
                      message={rowError ? { text: rowError, tone: "danger" } : null}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </DrawerSheet>
  );
}
