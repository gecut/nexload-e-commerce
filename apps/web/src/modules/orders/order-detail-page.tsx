"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { orderStatusClass, orderStatusLabels } from "./order-status";

import { api, readableApiError } from "@/shared/lib/api.client";
import { formatMoney, formatNumber } from "@/shared/lib/format";
import { AccountAccessState } from "@/shared/ui/account-access-state";
import { ArrowLeftIcon, CheckIcon } from "@/shared/ui/icons";


type Order = Awaited<ReturnType<typeof api.orders.detail>>;

export function OrderDetailPage({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const paymentKey = useRef<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setOrder(await api.orders.detail({ orderId }));
      setMessage(null);
    } catch (error) {
      setMessage(readableApiError(error));
    }
  }, [orderId]);

  useEffect(() => {
    let active = true;
    void api.orders.detail({ orderId }).then((nextOrder) => {
      if (!active) return;
      setOrder(nextOrder);
      setMessage(null);
    }).catch((error) => {
      if (active) setMessage(readableApiError(error));
    });
    return () => { active = false; };
  }, [orderId]);

  async function pay() {
    if (!order) return;
    setPending(true);
    setMessage(null);
    try {
      paymentKey.current ??= crypto.randomUUID();
      const attempt = await api.payments.createAttempt({ idempotencyKey: paymentKey.current, orderId: order.id, });
      window.location.assign(attempt.redirectUrl);
    } catch (error) {
      setMessage(readableApiError(error));
      setPending(false);
    }
  }

  async function cancel(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!order) return;
    setPending(true);
    try {
      await api.orders.cancel({ orderId: order.id, reason });
      setReason("");
      await refresh();
      setMessage("سفارش لغو شد و موجودی اقلام بازگردانده شد.");
    } catch (error) {
      setMessage(readableApiError(error));
    } finally {
      setPending(false);
    }
  }

  if (!order) return <AccountAccessState message={message} />;
  return (
    <div>
      <Link className="inline-flex items-center gap-2 text-sm font-black text-accent" href="/profile/orders"><ArrowLeftIcon className="size-4 rotate-180" />بازگشت به سفارش‌ها</Link>
      <header className="mt-5 flex flex-wrap items-end justify-between gap-4"><div><span className="text-xs text-foreground/60">شماره سفارش</span><h1 className="mt-1 text-3xl font-black md:text-5xl" dir="ltr">#{String(order.id)}</h1></div><span className={`rounded-full px-4 py-2 text-sm font-black ${orderStatusClass(order.status)}`}>{orderStatusLabels[order.status]}</span></header>

      <div className="mt-8 grid items-start gap-6 xl:grid-cols-[1.25fr_.75fr]">
        <section><h2 className="text-xl font-black">اقلام سفارش</h2><ul className="mt-4 grid gap-3">{order.items.map((item) => <li key={String(item.id)} className="rounded-2xl border bg-background p-5"><div className="flex flex-wrap justify-between gap-4"><div><Link className="font-black hover:text-accent" href={`/shop/${item.productSnapshot.slug}`}>{item.productSnapshot.title}</Link><p className="mt-1 text-xs text-foreground/60">{item.productSnapshot.variantTitle} · {item.productSnapshot.sku}</p></div><div className="text-end"><p className="font-black">{formatMoney(item.lineTotal)}</p><p className="mt-1 text-xs text-foreground/60">{formatNumber(item.quantity)} × {formatMoney(item.unitPrice)}</p></div></div>{item.pricingSnapshot.source === "tier" ? <span className="mt-3 inline-flex rounded-full bg-success/10 px-3 py-1 text-[10px] font-black text-success">قیمت تعدادی اعمال شده</span> : null}</li>)}</ul></section>
        <aside className="grid gap-5 xl:sticky xl:top-28"><section className="rounded-3xl bg-brand-ink p-6 text-background"><h2 className="text-xl font-black">خلاصه پرداخت</h2><dl className="mt-5 grid gap-3 text-sm"><div className="flex justify-between"><dt className="text-background/60">مبلغ نهایی</dt><dd className="font-black">{formatMoney(order.finalAmount)}</dd></div>{order.discountSnapshot ? <div className="flex justify-between text-success-on-brand"><dt>تخفیف ({order.discountSnapshot.code})</dt><dd className="font-black">− {formatMoney(order.discountSnapshot.amount ?? 0)}</dd></div> : null}</dl>{order.availableActions.includes("pay") ? <button className="mt-6 min-h-13 w-full rounded-xl bg-accent font-black disabled:opacity-50" disabled={pending} onClick={() => void pay()} type="button">{pending ? "در حال انتقال…" : "پرداخت سفارش"}</button> : <div className="mt-5 flex items-center gap-2 rounded-xl bg-background/8 p-3 text-sm"><CheckIcon className="size-5 text-success-on-brand" />این سفارش نیاز به پرداخت ندارد.</div>}</section><section className="rounded-3xl border bg-background p-6"><h2 className="text-lg font-black">نشانی تحویل</h2><p className="mt-3 text-sm font-bold">{order.address.receiverName}</p><p className="mt-2 text-sm leading-7 text-foreground/60">{order.address.province}، {order.address.city}، {order.address.fullAddress}</p><p className="mt-2 text-xs text-foreground/60" dir="ltr">{order.address.phone} · {order.address.postalCode}</p></section>{order.availableActions.includes("cancel") ? <form className="rounded-3xl border bg-background p-6" onSubmit={(event) => void cancel(event)}><h2 className="text-lg font-black text-danger">لغو سفارش</h2><label className="mt-4 grid gap-2 text-sm font-bold">دلیل لغو<textarea className="field min-h-24" maxLength={500} minLength={3} onChange={(event) => setReason(event.target.value)} required value={reason} /></label><button className="mt-3 min-h-12 w-full rounded-xl border border-danger/25 font-black text-danger disabled:opacity-50" disabled={pending} type="submit">ثبت لغو سفارش</button></form> : null}</aside>
      </div>
      {message ? <p aria-live="polite" className="mt-6 rounded-xl bg-overlay px-4 py-3 text-sm leading-7">{message}</p> : null}
    </div>
  );
}
