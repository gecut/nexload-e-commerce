"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { api, readableApiError } from "@/shared/lib/api.client";
import { formatMoney } from "@/shared/lib/format";
import { AccountAccessState } from "@/shared/ui/account-access-state";

type Overview = {
  addressCount: number
  latestOrder: Awaited<ReturnType<typeof api.orders.list>>["items"][number] | null
  unreadCount: number
  user: Awaited<ReturnType<typeof api.auth.me>>
  wishlistCount: number
};

export function ProfileOverview() {
  const [data, setData] = useState<Overview | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.all([
      api.auth.me({}),
      api.customers.listAddresses({}),
      api.orders.list({ page: 1, pageSize: 1 }),
      api.wishlist.list({}),
      api.notifications.unreadCount({}),
    ]).then(([user, addresses, orders, wishlist, unread]) => {
      if (active) setData({ addressCount: addresses.length, latestOrder: orders.items[0] ?? null, unreadCount: unread.count, user, wishlistCount: wishlist.length, });
    }).catch((error) => {
      if (active) setMessage(readableApiError(error));
    });
    return () => { active = false; };
  }, []);

  async function signOut() {
    await api.auth.signOut({}).catch(() => undefined);
    window.location.assign("/");
  }

  if (!data) return <AccountAccessState message={message} />;
  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-4"><div><span className="text-sm font-black text-accent">خوش آمدید</span><h1 className="mt-2 text-3xl font-black md:text-5xl">{data.user.displayName ?? "حساب من"}</h1><p className="mt-2 text-sm text-foreground/60" dir="ltr">{data.user.phone}</p></div><button className="rounded-xl border px-4 py-3 text-sm font-black text-danger" onClick={() => void signOut()} type="button">خروج از حساب</button></header>
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <SummaryCard href="/profile/orders" label="آخرین سفارش" value={data.latestOrder ? formatMoney(data.latestOrder.finalAmount) : "بدون سفارش"} />
        <SummaryCard href="/profile/addresses" label="نشانی‌های ذخیره‌شده" value={`${data.addressCount.toLocaleString("fa-IR")} نشانی`} />
        <SummaryCard href="/profile/notifications" label="اعلان‌های خوانده‌نشده" value={`${data.unreadCount.toLocaleString("fa-IR")} اعلان`} />
      </div>
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <section className="rounded-3xl border bg-background p-6"><h2 className="text-xl font-black">دسترسی سریع</h2><div className="mt-5 grid gap-2"><Link className="rounded-xl bg-accent px-4 py-3 text-center text-sm font-black text-background" href="/shop">ادامه خرید</Link><Link className="rounded-xl border px-4 py-3 text-center text-sm font-black" href="/cart">مشاهده سبد خرید</Link><Link className="rounded-xl border px-4 py-3 text-center text-sm font-black" href="/checkout">رفتن به تسویه حساب</Link></div></section>
        <section className="rounded-3xl border bg-background p-6"><h2 className="text-xl font-black">علاقه‌مندی‌ها</h2><p className="mt-3 text-sm leading-7 text-foreground/60">{data.wishlistCount > 0 ? `${data.wishlistCount.toLocaleString("fa-IR")} محصول در فهرست شما ذخیره شده است.` : "هنوز محصولی به علاقه‌مندی‌ها اضافه نکرده‌اید."}</p><Link className="mt-6 inline-flex font-black text-accent" href="/profile/wish-list">مشاهده فهرست</Link></section>
      </div>
    </div>
  );
}

function SummaryCard({ href, label, value }: { href: string; label: string; value: string }) {
  return <Link className="rounded-3xl border bg-background p-5 shadow-[0_10px_35px_rgb(20_28_105_/_0.045)] transition hover:border-accent" href={href}><span className="text-xs font-bold text-foreground/60">{label}</span><strong className="mt-3 block text-lg font-black">{value}</strong></Link>;
}
