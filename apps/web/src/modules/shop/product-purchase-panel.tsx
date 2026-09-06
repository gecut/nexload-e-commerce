"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { api, readableApiError } from "@/shared/lib/api.client";
import { announceCartUpdated } from "@/shared/lib/cart-events";
import { formatMoney, formatNumber } from "@/shared/lib/format";
import { SubmitButton } from "@/shared/ui/form-controls";
import { BagIcon, HeartIcon, MinusIcon, PlusIcon } from "@/shared/ui/icons";

import type { AwaitedProduct } from "./types";

type ProductPurchasePanelProps = {
  product: AwaitedProduct
};

export function ProductPurchasePanel({ product }: ProductPurchasePanelProps) {
  const available = product.variants.filter((variant) => variant.active && variant.stockQuantity > 0);
  const [variantId, setVariantId] = useState(String(available[0]?.id ?? ""));
  const selected = available.find((variant) => String(variant.id) === variantId) ?? available[0];
  const [quantity, setQuantity] = useState(1);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [wished, setWished] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    void api.wishlist.list({}).then((items) => {
      if (active) setWished(items.some((item) => item.id === product.id));
    }).catch(() => undefined);
    return () => { active = false; };
  }, [product.id]);

  const pricing = (() => {
    if (!selected) return { lineTotal: 0, unitPrice: 0, };
    const tier = selected.pricingTiers
      .filter((item) => item.minimumQuantity <= quantity)
      .at(-1);
    const unitPrice = tier?.unitPrice ?? selected.price;
    return { lineTotal: unitPrice * quantity, unitPrice, };
  })();

  function updateQuantity(next: number) {
    if (!selected) return;
    setQuantity(Math.max(1, Math.min(selected.stockQuantity, next)));
  }

  async function addToCart() {
    if (!selected) return;
    setPending(true);
    setMessage(null);
    try {
      await api.cart.setItem({ quantity, variantId: selected.id });
      announceCartUpdated();
      setMessage("محصول با تعداد انتخاب‌شده به سبد خرید اضافه شد.");
    } catch (error) {
      setMessage(readableApiError(error));
    } finally {
      setPending(false);
    }
  }

  async function toggleWishlist() {
    try {
      const result = await api.wishlist.toggle({ productId: product.id });
      setWished(result.wished);
      setMessage(result.wished ? "محصول به علاقه‌مندی‌ها اضافه شد." : "محصول از علاقه‌مندی‌ها حذف شد.");
    } catch (error) {
      setMessage(readableApiError(error));
    }
  }

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-accent">
        {product.categories.map((category) => (
          <Link key={String(category.id)} className="rounded-full bg-accent/8 px-3 py-1.5" href={`/shop/c/${category.slug}`}>{category.title}</Link>
        ))}
      </div>
      <h1 className="mt-4 text-3xl font-black leading-[1.45] text-balance md:text-5xl">{product.title}</h1>
      <p className="mt-3 text-sm text-foreground/60">شناسه محصول: <span dir="ltr">{product.slug}</span></p>

      {available.length > 0 && selected ? (
        <div className="mt-8 rounded-3xl border bg-background p-5 shadow-[0_18px_55px_rgb(20_28_105_/_0.07)] md:p-7">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-5">
            <div>
              <span className="text-xs text-foreground/60">قیمت هر واحد</span>
              <p className="mt-1 text-2xl font-black text-brand-ink">{formatMoney(pricing.unitPrice)}</p>
              {pricing.unitPrice < selected.price ? <del className="text-xs text-foreground/60">{formatMoney(selected.price)}</del> : null}
            </div>
            <span className="rounded-full bg-success/10 px-3 py-1.5 text-xs font-black text-success">{formatNumber(selected.stockQuantity)} عدد موجود</span>
          </div>

          <label className="mt-5 grid gap-2 text-sm font-black">
            انتخاب مدل
            <select
              className="field"
              onChange={(event) => {
                setVariantId(event.target.value);
                setQuantity(1);
              }}
              value={variantId}
            >
              {available.map((variant) => <option key={String(variant.id)} value={String(variant.id)}>{variant.title} - {formatMoney(variant.price)}</option>)}
            </select>
          </label>

          {selected.pricingTiers.length > 0 ? (
            <div className="mt-5">
              <p className="text-sm font-black">قیمت تعدادی</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {selected.pricingTiers.map((tier) => (
                  <button
                    key={tier.minimumQuantity}
                    className="flex items-center justify-between rounded-xl border px-3 py-3 text-start text-xs transition-colors hover:border-accent hover:bg-accent/5"
                    onClick={() => updateQuantity(tier.minimumQuantity)}
                    type="button"
                  >
                    <strong>از {formatNumber(tier.minimumQuantity)} عدد</strong>
                    <span className="text-accent">{formatMoney(tier.unitPrice)}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="flex h-13 items-center rounded-xl border bg-overlay/50">
              <button aria-label="کم کردن تعداد" className="grid size-12 place-items-center disabled:opacity-30" disabled={quantity <= 1} onClick={() => updateQuantity(quantity - 1)} type="button"><MinusIcon className="size-4" /></button>
              <input
                aria-label="تعداد"
                className="w-14 bg-transparent text-center font-black outline-none"
                inputMode="numeric"
                max={selected.stockQuantity}
                min="1"
                onChange={(event) => updateQuantity(Number(event.target.value) || 1)}
                type="number"
                value={quantity}
              />
              <button aria-label="زیاد کردن تعداد" className="grid size-12 place-items-center disabled:opacity-30" disabled={quantity >= selected.stockQuantity} onClick={() => updateQuantity(quantity + 1)} type="button"><PlusIcon className="size-4" /></button>
            </div>
            <div className="ms-auto text-end">
              <span className="text-[11px] text-foreground/60">مبلغ این ردیف</span>
              <p className="font-black">{formatMoney(pricing.lineTotal)}</p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-[1fr_auto] gap-2">
            <SubmitButton isPending={pending} onPress={() => void addToCart()} pendingLabel="در حال افزودن…" type="button">
              <BagIcon className="size-5" />افزودن به سبد خرید
            </SubmitButton>
            <button aria-label={wished ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"} aria-pressed={wished ?? false} className="grid size-14 place-items-center rounded-xl border text-accent transition-colors hover:bg-accent/8" onClick={() => void toggleWishlist()} type="button"><HeartIcon className={`size-6 ${wished ? "fill-current" : ""}`} /></button>
          </div>
          {message ? <p aria-live="polite" className="mt-4 rounded-xl bg-overlay px-4 py-3 text-sm leading-7">{message}</p> : null}
        </div>
      ) : (
        <div className="mt-8 rounded-3xl border border-dashed p-7 text-center">
          <h2 className="font-black">این محصول فعلاً موجود نیست</h2>
          <p className="mt-2 text-sm text-foreground/60">برای دیدن مدل‌های موجود به فروشگاه برگردید.</p>
          <Link className="mt-5 inline-flex rounded-xl bg-brand-ink px-5 py-3 text-sm font-black text-background" href="/shop">مشاهده محصولات</Link>
        </div>
      )}
    </div>
  );
}
