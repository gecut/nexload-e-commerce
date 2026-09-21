"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import { api, readableApiError } from "@/shared/lib/api.client";
import { announceCartUpdated } from "@/shared/lib/cart-events";
import { formatMoney, formatNumber } from "@/shared/lib/format";
import { BagIcon, MinusIcon, PlusIcon } from "@/shared/ui/icons";

type Cart = Awaited<ReturnType<typeof api.cart.get>>;
type Quote = Awaited<ReturnType<typeof api.cart.quote>>;

export function CartPage() {
  const [cart, setCart] = useState<Cart | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [discountCode, setDiscountCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void api.cart.get({}).then((result) => {
      if (!active) return;
      setCart(result);
      setQuote(null);
      setMessage(null);
    }).catch((error) => {
      if (active) setMessage(readableApiError(error));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  async function changeQuantity(item: NonNullable<Cart>["items"][number], quantity: number) {
    setPendingId(String(item.id));
    try {
      const next = quantity <= 0
        ? await api.cart.removeItem({ itemId: item.id })
        : await api.cart.setItem({ quantity, variantId: item.variant.id });
      setCart(next);
      setQuote(null);
      announceCartUpdated();
    } catch (error) {
      setMessage(readableApiError(error));
    } finally {
      setPendingId(null);
    }
  }

  async function applyDiscount(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const result = await api.cart.quote({ ...(discountCode.trim() ? { discountCode: discountCode.trim(), } : {}) });
      setQuote(result);
      setMessage(result.discountResult.status === "applied" ? "کد تخفیف با موفقیت اعمال شد." : result.discountResult.status === "rejected" ? "این کد تخفیف برای سبد فعلی قابل استفاده نیست." : null);
    } catch (error) {
      setMessage(readableApiError(error));
    }
  }

  async function clearCart() {
    setPendingId("all");
    try {
      const result = await api.cart.clear({});
      setCart(result);
      setQuote(null);
      announceCartUpdated();
    } catch (error) {
      setMessage(readableApiError(error));
    } finally {
      setPendingId(null);
    }
  }

  if (loading) return <div className="site-container min-h-[65dvh] pt-32"><div className="h-80 animate-pulse rounded-3xl bg-overlay" /></div>;
  if (!cart) return <AccountRequired message={message} />;
  if (cart.items.length === 0) return <EmptyCart />;
  const finalSubtotal = quote?.discountedSubtotal ?? cart.subtotal;

  return (
    <div className="bg-background-secondary pb-20 pt-28 md:pt-32">
      <div className="site-container">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><span className="text-sm font-black text-accent">سبد خرید شما</span><h1 className="mt-2 text-3xl font-black md:text-5xl">مرور و تکمیل خرید</h1></div><button className="text-sm font-black text-danger disabled:opacity-40" disabled={pendingId === "all"} onClick={() => void clearCart()} type="button">پاک کردن سبد</button></header>
        <div className="grid items-start gap-7 lg:grid-cols-[1.35fr_.65fr]">
          <ul className="grid gap-4">
            {cart.items.map((item) => (
              <li key={String(item.id)} className="grid gap-4 rounded-3xl border bg-background p-4 shadow-[0_12px_40px_rgb(20_28_105_/_0.045)] sm:grid-cols-[8rem_1fr_auto] sm:items-center">
                <Link className="relative aspect-square overflow-hidden rounded-2xl bg-overlay" href={`/shop/${item.product.slug}`}>{item.product.image ? <Image alt={item.product.image.alt} className="object-contain p-2" fill sizes="128px" src={item.product.image.url} /> : <BagIcon className="absolute left-1/2 top-1/2 size-9 -translate-x-1/2 -translate-y-1/2 text-foreground/25" />}</Link>
                <div><Link className="font-black hover:text-accent" href={`/shop/${item.product.slug}`}>{item.product.title}</Link><p className="mt-1 text-xs text-foreground/60">{item.variant.title} · {item.variant.sku}</p><p className="mt-3 text-sm font-black">{formatMoney(item.unitPrice)} <span className="font-normal text-foreground/60">هر واحد</span></p>{item.savingsAmount > 0 ? <p className="mt-1 text-xs font-bold text-success">صرفه‌جویی این ردیف: {formatMoney(item.savingsAmount)}</p> : null}{item.nextTier ? <button className="mt-2 text-start text-xs font-bold text-accent" onClick={() => void changeQuantity(item, item.nextTier!.minimumQuantity)} type="button">با خرید {formatNumber(item.nextTier.minimumQuantity)} عدد، پله بعدی فعال می‌شود.</button> : null}</div>
                <div className="flex items-center justify-between gap-4 sm:grid sm:justify-items-end"><p className="font-black">{formatMoney(item.lineTotal)}</p><div className="flex h-11 items-center rounded-xl border bg-overlay/50"><button aria-label="کم کردن تعداد" className="grid size-10 place-items-center disabled:opacity-30" disabled={pendingId === String(item.id)} onClick={() => void changeQuantity(item, item.quantity - 1)} type="button"><MinusIcon className="size-4" /></button><span className="w-10 text-center text-sm font-black">{formatNumber(item.quantity)}</span><button aria-label="زیاد کردن تعداد" className="grid size-10 place-items-center disabled:opacity-30" disabled={pendingId === String(item.id)} onClick={() => void changeQuantity(item, item.quantity + 1)} type="button"><PlusIcon className="size-4" /></button></div><button className="text-xs font-black text-danger" disabled={pendingId === String(item.id)} onClick={() => void changeQuantity(item, 0)} type="button">حذف</button></div>
              </li>
            ))}
          </ul>

          <aside className="rounded-3xl bg-surface p-5 text-surface-foreground shadow-[0_20px_60px_rgb(20_28_105_/_0.16)] lg:sticky lg:top-28 md:p-7"><h2 className="text-xl font-black">خلاصه سبد</h2><dl className="mt-6 grid gap-3 text-sm"><div className="flex justify-between"><dt className="text-muted">جمع کالاها</dt><dd className="font-black">{formatMoney(cart.subtotal)}</dd></div>{quote?.discountResult.status === "applied" ? <div className="flex justify-between text-success"><dt>تخفیف</dt><dd className="font-black">− {formatMoney(quote.discountResult.discountAmount)}</dd></div> : null}<div className="mt-2 flex justify-between border-t border-border pt-4 text-base"><dt className="font-black">قابل پرداخت پیش از ارسال</dt><dd className="font-black">{formatMoney(finalSubtotal)}</dd></div></dl><form className="mt-6 grid gap-2" onSubmit={(event) => void applyDiscount(event)}><label className="text-xs font-bold text-muted" htmlFor="discount-code">کد تخفیف</label><div className="flex gap-2"><input className="min-w-0 flex-1 rounded-xl border border-field-border bg-field px-3 py-3 text-sm text-field-foreground placeholder:text-field-placeholder focus:border-field-border-focus" id="discount-code" onChange={(event) => setDiscountCode(event.target.value)} value={discountCode} /><button className="rounded-xl bg-background px-4 text-sm font-black text-foreground" type="submit">اعمال</button></div></form>{message ? <p aria-live="polite" className="mt-4 rounded-xl bg-surface-secondary px-3 py-3 text-xs leading-6">{message}</p> : null}<Link className="mt-6 inline-flex min-h-14 w-full items-center justify-center rounded-xl bg-accent px-5 font-black shadow-[0_12px_28px_rgb(55_72_245_/_0.3)] text-accent-foreground" href="/checkout">ادامه و انتخاب ارسال</Link><p className="mt-3 text-center text-[11px] leading-5 text-muted">قیمت، موجودی و تخفیف هنگام ثبت سفارش دوباره بررسی می‌شود.</p></aside>
        </div>
      </div>
    </div>
  );
}

function EmptyCart() {
  return <div className="site-container grid min-h-[70dvh] place-items-center pt-24"><div className="max-w-lg text-center"><span className="mx-auto grid size-20 place-items-center rounded-full bg-accent/8 text-accent"><BagIcon className="size-9" /></span><h1 className="mt-6 text-3xl font-black">سبد خرید شما خالی است</h1><p className="mt-3 text-sm leading-7 text-foreground/60">محصولات را ببینید و مدل و تعداد مناسب را به سبد اضافه کنید.</p><Link className="mt-7 inline-flex min-h-13 items-center rounded-xl bg-accent px-6 font-black text-accent-foreground" href="/shop">رفتن به فروشگاه</Link></div></div>;
}

function AccountRequired({ message }: { message: string | null }) {
  return <div className="site-container grid min-h-[70dvh] place-items-center pt-24"><div className="max-w-lg rounded-3xl border bg-background p-8 text-center"><h1 className="text-2xl font-black">برای دیدن سبد وارد شوید</h1><p className="mt-3 text-sm leading-7 text-foreground/60">سبد خرید به حساب شما متصل است تا قیمت و موجودی دقیق نگهداری شود.</p>{message ? <p className="mt-3 text-xs text-danger">{message}</p> : null}<Link className="mt-6 inline-flex min-h-13 items-center rounded-xl bg-accent px-6 font-black text-accent-foreground" href="/auth">ورود یا ثبت‌نام</Link></div></div>;
}
