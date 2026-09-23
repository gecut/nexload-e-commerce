"use client";

import { Button } from "@heroui/react";
import { Bag as BagIcon } from "@solar-icons/react-perf/category/shopping/Linear";
import {
  AddCircle as PlusIcon,
  MinusCircle as MinusIcon,
  TrashBinTrash as TrashIcon,
} from "@solar-icons/react-perf/category/ui/Linear";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useCart } from "./cart-provider";

import { formatMoney, formatNumber } from "@/shared/lib/format";
import { DrawerSheet } from "@/shared/ui/drawer";

export function CartDrawer() {
  const {
    cart,
    closeCart,
    isEmpty,
    isLoading,
    isOpen,
    itemCount,
    pendingItemIds,
    removeItem,
    updateQuantity,
  } = useCart();

  const router = useRouter();

  function handleProceedToCheckout() {
    closeCart({ isNavigating: true });
    router.push("/checkout");
  }


  const title = "سبد خرید";
  const description =
    itemCount > 0 ? `${formatNumber(itemCount)} کالا در سبد شما` : undefined;

  const footer = isEmpty ? null : (
    <div className="grid gap-3">
      <div className="flex items-center justify-between text-sm">
        <span className="text-foreground/70 font-bold">مبلغ کل کالاها:</span>
        <span className="text-foreground text-base font-black">
          {formatMoney(cart?.subtotal ?? 0)}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2 pt-1">
        <Link
          className="border-border/80 hover:bg-overlay text-foreground flex min-h-12 items-center justify-center rounded-xl border px-3 text-center text-sm font-bold transition-colors select-none"
          href="/cart"
          onClick={() => closeCart({ isNavigating: true })}
        >
          مشاهده کامل سبد
        </Link>
        <Button
          className="min-h-12 text-sm font-black cursor-pointer"
          onPress={handleProceedToCheckout}
          variant="primary"
        >
          تکمیل خرید
        </Button>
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
            <div className="bg-overlay h-20 animate-pulse rounded-2xl" />
            <div className="bg-overlay h-20 animate-pulse rounded-2xl" />
          </div>
        ) : isEmpty ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <span className="bg-accent/10 text-accent grid size-16 place-items-center rounded-full">
              <BagIcon className="size-8" />
            </span>
            <p className="mt-4 text-base font-black">سبد خرید شما خالی است</p>
            <p className="text-foreground/60 mt-1 text-xs">
              محصولات فروشگاه را بررسی کنید و مدل دلخواه خود را اضافه کنید.
            </p>
            <Link
              className="bg-accent text-accent-foreground mt-6 inline-flex min-h-11 items-center justify-center rounded-xl px-5 text-sm font-bold"
              href="/shop"
              onClick={() => closeCart({ isNavigating: true })}
            >
              رفتن به فروشگاه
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
                    className="bg-overlay relative aspect-square overflow-hidden rounded-xl"
                    href={`/shop/${item.product.slug}`}
                    onClick={() => closeCart({ isNavigating: true })}
                  >
                    {item.product.image ? (
                      <Image
                        alt={item.product.image.alt ?? item.product.title}
                        className="object-contain p-1"
                        fill
                        sizes="72px"
                        src={item.product.image.url}
                      />
                    ) : (
                      <BagIcon className="text-foreground/20 absolute top-1/2 left-1/2 size-7 -translate-x-1/2 -translate-y-1/2" />
                    )}
                  </Link>

                  <div className="min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        className="hover:text-accent truncate text-xs font-black"
                        href={`/shop/${item.product.slug}`}
                        onClick={() => closeCart({ isNavigating: true })}
                      >
                        {item.product.title}
                      </Link>
                      <button
                        aria-label="حذف از سبد"
                        className="text-foreground/40 hover:text-danger grid size-6 shrink-0 place-items-center transition-colors disabled:opacity-30 cursor-pointer"
                        data-base-ui-swipe-ignore
                        disabled={isItemPending}
                        onClick={() => void removeItem(item.id, item.variant.id)}
                        type="button"
                      >
                        <TrashIcon className="size-4" />
                      </button>
                    </div>

                    <p className="text-foreground/60 mt-0.5 text-[11px]">
                      {item.variant.title}
                      {item.variant.sku ? ` · ${item.variant.sku}` : ""}
                    </p>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-black">
                        {formatMoney(item.lineTotal)}
                      </span>

                      {/* Stepper */}
                      <div
                        className="border-border/80 bg-overlay/40 flex h-8 items-center rounded-lg border"
                        data-base-ui-swipe-ignore
                      >
                        <button
                          aria-label="کم کردن تعداد"
                          className="grid size-7 place-items-center disabled:opacity-30 cursor-pointer"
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
                        <span className="w-6 text-center text-xs font-bold tabular-nums">
                          {formatNumber(item.quantity)}
                        </span>
                        <button
                          aria-label="زیاد کردن تعداد"
                          className="grid size-7 place-items-center disabled:opacity-30 cursor-pointer"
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
                      <p className="text-accent mt-1 text-[10px] font-bold">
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
