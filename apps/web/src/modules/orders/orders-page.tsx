"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { orderStatusClass, orderStatusLabels } from "./order-status";

import { api, readableApiError } from "@/shared/lib/api.client";
import { formatMoney } from "@/shared/lib/format";
import { AccountAccessState } from "@/shared/ui/account-access-state";
import { ArrowLeftIcon } from "@/shared/ui/icons";


type Result = Awaited<ReturnType<typeof api.orders.list>>;

export function OrdersPage() {
  const [result, setResult] = useState<Result | null>(null);
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void api.orders.list({ page, pageSize: 10 }).then((next) => {
      if (active) setResult(next);
    }).catch((error) => {
      if (active) setMessage(readableApiError(error));
    });
    return () => { active = false; };
  }, [page]);

  function changePage(nextPage: number) {
    setResult(null);
    setMessage(null);
    setPage(nextPage);
  }

  if (!result) return <AccountAccessState message={message} />;
  return (
    <div>
      <header><span className="text-sm font-black text-accent">تاریخچه خرید</span><h1 className="mt-2 text-3xl font-black md:text-5xl">سفارش‌های من</h1><p className="mt-3 text-sm text-foreground/60">وضعیت هر سفارش از سیستم اصلی فروشگاه خوانده می‌شود.</p></header>
      {result.items.length > 0 ? <ul className="mt-8 grid gap-4">{result.items.map((order) => <li key={String(order.id)}><Link className="flex flex-col gap-4 rounded-3xl border bg-background p-5 shadow-[0_10px_35px_rgb(20_28_105_/_0.04)] transition hover:border-accent sm:flex-row sm:items-center sm:justify-between" href={`/profile/orders/${order.id}`}><div><span className="text-xs text-foreground/60">شماره سفارش</span><h2 className="mt-1 font-black" dir="ltr">#{String(order.id)}</h2></div><span className={`w-fit rounded-full px-3 py-1.5 text-xs font-black ${orderStatusClass(order.status)}`}>{orderStatusLabels[order.status]}</span><div className="sm:text-end"><span className="text-xs text-foreground/60">مبلغ نهایی</span><p className="mt-1 font-black">{formatMoney(order.finalAmount)}</p></div><ArrowLeftIcon className="size-5 text-accent" /></Link></li>)}</ul> : <div className="mt-8 rounded-3xl border border-dashed p-12 text-center"><h2 className="text-xl font-black">هنوز سفارشی ثبت نشده است</h2><Link className="mt-5 inline-flex rounded-xl bg-accent px-5 py-3 font-black text-background" href="/shop">شروع خرید</Link></div>}
      {result.totalPages > 1 ? <div className="mt-8 flex justify-center gap-2"><button className="rounded-xl border px-4 py-2 text-sm font-black disabled:opacity-30" disabled={page <= 1} onClick={() => changePage(page - 1)} type="button">قبلی</button><span className="rounded-xl bg-overlay px-4 py-2 text-sm font-black">{page.toLocaleString("fa-IR")} از {result.totalPages.toLocaleString("fa-IR")}</span><button className="rounded-xl border px-4 py-2 text-sm font-black disabled:opacity-30" disabled={page >= result.totalPages} onClick={() => changePage(page + 1)} type="button">بعدی</button></div> : null}
    </div>
  );
}
