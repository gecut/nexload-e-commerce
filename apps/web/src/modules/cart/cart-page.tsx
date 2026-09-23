"use client";

import { Bag as BagIcon } from "@solar-icons/react-perf/category/shopping/Linear";
import {
  AddCircle as PlusIcon,
  MinusCircle as MinusIcon,
  TrashBinTrash as TrashIcon,
} from "@solar-icons/react-perf/category/ui/Linear";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import { useCart, type CartItemData } from "./cart-provider";

import { api, readableApiError } from "@/shared/lib/api.client";
import { formatMoney, formatNumber } from "@/shared/lib/format";

type Quote = Awaited<ReturnType<typeof api.cart.quote>>;

export function CartPage() {
  const {
    cart,
    clearCart,
    isEmpty,
    isLoading,
    pendingItemIds,
    removeItem,
    updateQuantity,
  } = useCart();

  const [quote, setQuote] = useState<Quote | null>(null);
  const [discountCode, setDiscountCode] = useState("");
  const [discountPending, setDiscountPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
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
  }, []);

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

  if (isLoading) {
    return (
      <div className="site-container min-h-[65dvh] pt-32">
        <div className="bg-overlay h-80 animate-pulse rounded-3xl" />
      </div>
    );
  }

  if (isEmpty || !cart) {
    return <EmptyCart />;
  }

  const finalSubtotal = quote?.discountedSubtotal ?? cart.subtotal;
  const isClearingAll = pendingItemIds.has("all");
  const checkoutHref = isAuthenticated ? "/checkout" : "/auth?return=/checkout";

  return (
    <div className="bg-background-secondary pt-28 pb-20 md:pt-32">
      <div className="site-container">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-accent text-sm font-black">سبد خرید شما</span>
            <h1 className="mt-2 text-3xl font-black md:text-5xl">
              مرور و تکمیل خرید
            </h1>
          </div>
          <button
            className="text-danger text-sm font-black disabled:opacity-40"
            disabled={isClearingAll}
            onClick={() => void clearCart()}
            type="button"
          >
            پاک کردن سبد
          </button>
        </header>

        <div className="grid items-start gap-7 lg:grid-cols-[1.35fr_.65fr]">
          <ul className="grid gap-4">
            {cart.items.map((item: CartItemData) => {
              const isItemPending =
                pendingItemIds.has(item.variant.id) ||
                pendingItemIds.has(item.id);

              return (
                <li
                  key={String(item.id)}
                  className={`border-border bg-background shadow-[0_12px_40px_rgb(20_28_105_/_0.045)] grid gap-4 rounded-3xl border p-4 sm:grid-cols-[8rem_1fr_auto] sm:items-center ${
                    isItemPending ? "opacity-60" : ""
                  }`}
                >
                  <Link
                    className="bg-overlay relative aspect-square overflow-hidden rounded-2xl"
                    href={`/shop/${item.product.slug}`}
                  >
                    {item.product.image ? (
                      <Image
                        alt={item.product.image.alt ?? item.product.title}
                        className="object-contain p-2"
                        fill
                        sizes="128px"
                        src={item.product.image.url}
                      />
                    ) : (
                      <BagIcon className="text-foreground/25 absolute top-1/2 left-1/2 size-9 -translate-x-1/2 -translate-y-1/2" />
                    )}
                  </Link>

                  <div>
                    <Link
                      className="hover:text-accent font-black transition-colors"
                      href={`/shop/${item.product.slug}`}
                    >
                      {item.product.title}
                    </Link>
                    <p className="text-foreground/60 mt-1 text-xs">
                      {item.variant.title} · {item.variant.sku}
                    </p>
                    <p className="mt-3 text-sm font-black">
                      {formatMoney(item.unitPrice)}{" "}
                      <span className="text-foreground/60 font-normal">
                        هر واحد
                      </span>
                    </p>
                    {item.savingsAmount > 0 ? (
                      <p className="text-success mt-1 text-xs font-bold">
                        صرفه‌جویی این ردیف: {formatMoney(item.savingsAmount)}
                      </p>
                    ) : null}
                    {item.nextTier ? (
                      <button
                        className="text-accent mt-2 text-start text-xs font-bold"
                        onClick={() =>
                          void updateQuantity(
                            item.variant.id,
                            item.nextTier!.minimumQuantity,
                            item.id,
                          )
                        }
                        type="button"
                      >
                        با خرید {formatNumber(item.nextTier.minimumQuantity)}{" "}
                        عدد، پله بعدی فعال می‌شود.
                      </button>
                    ) : null}
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:grid sm:justify-items-end">
                    <p className="font-black">{formatMoney(item.lineTotal)}</p>
                    <div className="border-border bg-overlay/50 flex h-11 items-center rounded-xl border">
                      <button
                        aria-label="کم کردن تعداد"
                        className="grid size-10 place-items-center disabled:opacity-30"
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
                        <MinusIcon className="size-4" />
                      </button>
                      <span className="w-10 text-center text-sm font-black tabular-nums">
                        {formatNumber(item.quantity)}
                      </span>
                      <button
                        aria-label="زیاد کردن تعداد"
                        className="grid size-10 place-items-center disabled:opacity-30"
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
                        <PlusIcon className="size-4" />
                      </button>
                    </div>
                    <button
                      className="text-danger flex items-center gap-1 text-xs font-black disabled:opacity-30"
                      disabled={isItemPending}
                      onClick={() => void removeItem(item.id, item.variant.id)}
                      type="button"
                    >
                      <TrashIcon className="size-3.5" />
                      حذف
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          <aside className="bg-surface text-surface-foreground shadow-[0_20px_60px_rgb(20_28_105_/_0.16)] rounded-3xl p-5 md:p-7 lg:sticky lg:top-28">
            <h2 className="text-xl font-black">خلاصه سبد</h2>
            <dl className="mt-6 grid gap-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">جمع کالاها</dt>
                <dd className="font-black">{formatMoney(cart.subtotal)}</dd>
              </div>
              {quote?.discountResult.status === "applied" ? (
                <div className="text-success flex justify-between">
                  <dt>تخفیف</dt>
                  <dd className="font-black">
                    − {formatMoney(quote.discountResult.discountAmount)}
                  </dd>
                </div>
              ) : null}
              <div className="border-border mt-2 flex justify-between border-t pt-4 text-base">
                <dt className="font-black">قابل پرداخت پیش از ارسال</dt>
                <dd className="font-black">{formatMoney(finalSubtotal)}</dd>
              </div>
            </dl>

            <form
              className="mt-6 grid gap-2"
              onSubmit={(event) => void applyDiscount(event)}
            >
              <label className="text-muted text-xs font-bold" htmlFor="discount-code">
                کد تخفیف
              </label>
              <div className="flex gap-2">
                <input
                  className="border-field-border bg-field text-field-foreground placeholder:text-field-placeholder focus:border-field-border-focus min-w-0 flex-1 rounded-xl border px-3 py-3 text-sm"
                  id="discount-code"
                  onChange={(event) => setDiscountCode(event.target.value)}
                  value={discountCode}
                />
                <button
                  className="bg-background text-foreground rounded-xl px-4 text-sm font-black disabled:opacity-50"
                  disabled={discountPending}
                  type="submit"
                >
                  اعمال
                </button>
              </div>
            </form>

            {message ? (
              <p
                aria-live="polite"
                className="bg-surface-secondary mt-4 rounded-xl px-3 py-3 text-xs leading-6"
              >
                {message}
              </p>
            ) : null}

            <Link
              className="bg-accent text-accent-foreground shadow-[0_12px_28px_rgb(55_72_245_/_0.3)] mt-6 inline-flex min-h-14 w-full items-center justify-center rounded-xl px-5 font-black"
              href={checkoutHref}
            >
              ادامه و انتخاب ارسال
            </Link>
            <p className="text-muted mt-3 text-center text-[11px] leading-5">
              قیمت، موجودی و تخفیف هنگام ثبت سفارش دوباره بررسی می‌شود.
            </p>
          </aside>
        </div>
      </div>
    </div>
  );
}

function EmptyCart() {
  return (
    <div className="site-container grid min-h-[70dvh] place-items-center pt-24">
      <div className="max-w-lg text-center">
        <span className="bg-accent/8 text-accent mx-auto grid size-20 place-items-center rounded-full">
          <BagIcon className="size-9" />
        </span>
        <h1 className="mt-6 text-3xl font-black">سبد خرید شما خالی است</h1>
        <p className="text-foreground/60 mt-3 text-sm leading-7">
          محصولات را ببینید و مدل و تعداد مناسب را به سبد اضافه کنید.
        </p>
        <Link
          className="bg-accent text-accent-foreground mt-7 inline-flex min-h-13 items-center rounded-xl px-6 font-black"
          href="/shop"
        >
          رفتن به فروشگاه
        </Link>
      </div>
    </div>
  );
}
