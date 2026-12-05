"use client";

import { Button } from "@heroui/react";
import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { Bag as BagIcon } from "@solar-icons/react-perf/category/shopping/Linear";
import {
  CheckCircle as CheckIcon,
  MinusCircle as MinusIcon,
  AddCircle as PlusIcon,
  TrashBinTrash as TrashIcon,
} from "@solar-icons/react-perf/category/ui/Linear";
import { UserCircle as UserIcon } from "@solar-icons/react-perf/category/users/Linear";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { api } from "@/shared/lib/api.client";
import { formatMoney, formatNumber } from "@/shared/lib/format";
import { loginRedirect } from "@/shared/lib/login-redirect";
import { CdnImage } from "@/shared/ui/cdn-image";
import { DrawerSheet } from "@/shared/ui/drawer";

import { useCart } from "./cart-provider";

export function CartDrawer() {
  const {
    cart,
    closeCart,
    flushPendingUpdates,
    isEmpty,
    isLoading,
    isOpen,
    itemCount,
    pendingItemIds,
    removeItem,
    updateQuantity,
  } = useCart();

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

  const footer = isEmpty ? null : (
    <div className="grid gap-3.5">
      <div className="flex items-center justify-between type-body">
        <span className="text-muted font-semibold">مبلغ کل کالاها:</span>
        <span className="text-foreground type-body font-semibold">
          {formatMoney(cart?.subtotal ?? 0)}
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
        <Link
          className="border-border/80 hover:bg-overlay text-foreground flex min-h-11 w-full items-center justify-center gap-2 rounded-control border px-3 text-center type-body font-semibold transition-colors select-none"
          href="/cart"
          onClick={() => closeCart({ isNavigating: true })}
        >
          <BagIcon className="size-4 shrink-0 text-muted" />
          <span>مشاهده کامل سبد</span>
          <ArrowLeftIcon className="size-4 shrink-0 ms-auto text-muted" />
        </Link>
      </div>
    </div>
  );

  return (
    <DrawerSheet
      description={description}
      footer={footer}
      onOpenChange={(open) => {
        if (!open) closeCart();
      }}
      open={isOpen}
      title={title}
    >
      <div className="min-h-48 px-1 py-2">
        {isLoading ? (
          <div className="grid gap-3">
            <div className="bg-overlay h-20 motion-safe:animate-pulse rounded-card" />
            <div className="bg-overlay h-20 motion-safe:animate-pulse rounded-card" />
          </div>
        ) : isEmpty ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <span className="bg-accent/10 text-accent grid size-16 place-items-center rounded-full">
              <BagIcon className="size-8" />
            </span>
            <p className="mt-4 type-body font-semibold">سبد خرید شما خالی است</p>
            <p className="text-muted mt-1 type-caption">
              محصولات فروشگاه را بررسی کنید و مدل دلخواه خود را اضافه کنید.
            </p>
            <Link
              className="bg-accent text-accent-foreground mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-5 type-body font-semibold"
              href="/shop"
              onClick={() => closeCart({ isNavigating: true })}
            >
              <span>رفتن به فروشگاه</span>
              <ArrowLeftIcon className="size-4 shrink-0" />
            </Link>
          </div>
        ) : (
          <ul className="divide-border/60 grid divide-y">
            {cart?.items.map((item) => {
              const isItemPending =
                pendingItemIds.has(item.variant.id) ||
                pendingItemIds.has(item.id);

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
                    <div className="flex items-start justify-between gap-inline">
                      <Link
                        className="hover:text-accent truncate type-label"
                        href={`/shop/${item.product.slug}`}
                        onClick={() => closeCart({ isNavigating: true })}
                      >
                        {item.product.title}
                      </Link>
                      <button
                        aria-label="حذف از سبد"
                        className="text-muted hover:text-danger grid size-control-sm shrink-0 place-items-center transition-colors disabled:opacity-30 cursor-pointer"
                        data-base-ui-swipe-ignore
                        disabled={isItemPending}
                        onClick={() => void removeItem(item.id, item.variant.id)}
                        type="button"
                      >
                        <TrashIcon className="size-4" />
                      </button>
                    </div>

                    <p className="text-muted mt-0.5 type-caption">
                      {item.variant.title}
                      {item.variant.sku ? ` · ${item.variant.sku}` : ""}
                    </p>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="type-label">
                        {formatMoney(item.lineTotal)}
                      </span>

                      {/* Stepper */}
                      <div
                        className="border-border/80 bg-overlay/40 flex h-control-sm items-center rounded-control border"
                        data-base-ui-swipe-ignore
                      >
                        <button
                          aria-label="کم کردن تعداد"
                          className="grid size-control-sm place-items-center disabled:opacity-30 cursor-pointer"
                          data-base-ui-swipe-ignore
                          disabled={isItemPending}
                          onClick={() =>
                            void updateQuantity(
                              item.variant.id,
                              item.quantity - 1,
                              item.id,
                            )
                          }
                          type="button"
                        >
                          <MinusIcon className="size-3.5" />
                        </button>
                        <span className="w-6 text-center type-label tabular-nums">
                          {formatNumber(item.quantity)}
                        </span>
                        <button
                          aria-label="زیاد کردن تعداد"
                          className="grid size-control-sm place-items-center disabled:opacity-30 cursor-pointer"
                          data-base-ui-swipe-ignore
                          disabled={isItemPending}
                          onClick={() =>
                            void updateQuantity(
                              item.variant.id,
                              item.quantity + 1,
                              item.id,
                            )
                          }
                          type="button"
                        >
                          <PlusIcon className="size-3.5" />
                        </button>
                      </div>
                    </div>

                    {item.nextTier ? (
                      <p className="text-accent mt-1 type-label">
                        با خرید {formatNumber(item.nextTier.minimumQuantity)}{" "}
                        عدد، تخفیف پلکانی فعال می‌شود.
                      </p>
                    ) : null}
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
