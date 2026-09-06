"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { api, readableApiError } from "@/shared/lib/api.client";
import { formatDate } from "@/shared/lib/format";
import { AccountAccessState } from "@/shared/ui/account-access-state";

type Notification = Awaited<ReturnType<typeof api.notifications.list>>["items"][number];

export function NotificationsPage() {
  const [items, setItems] = useState<Notification[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try { setItems((await api.notifications.list({ page: 1, pageSize: 50 })).items); }
    catch (error) { setMessage(readableApiError(error)); }
  }, []);

  useEffect(() => {
    let active = true;
    void api.notifications.list({ page: 1, pageSize: 50 }).then((result) => {
      if (active) setItems(result.items);
    }).catch((error) => {
      if (active) setMessage(readableApiError(error));
    });
    return () => { active = false; };
  }, []);

  async function markRead(notificationId: Notification["id"]) {
    try { await api.notifications.markRead({ notificationId }); await refresh(); }
    catch (error) { setMessage(readableApiError(error)); }
  }

  async function markAllRead() {
    try { await api.notifications.markAllRead({}); await refresh(); }
    catch (error) { setMessage(readableApiError(error)); }
  }

  if (!items) return <AccountAccessState message={message} />;
  return <div><header className="flex flex-wrap items-end justify-between gap-4"><div><span className="text-sm font-black text-accent">رویدادهای حساب</span><h1 className="mt-2 text-3xl font-black md:text-5xl">اعلان‌ها</h1></div>{items.some((item) => !item.readAt) ? <button className="rounded-xl border px-4 py-3 text-sm font-black text-accent" onClick={() => void markAllRead()} type="button">خواندن همه</button> : null}</header>{items.length > 0 ? <ul className="mt-8 grid gap-3">{items.map((item) => { const safeUrl = item.actionUrl?.startsWith("/") ? item.actionUrl : null; return <li key={String(item.id)} className={`rounded-2xl border bg-background p-5 ${item.readAt ? "opacity-70" : "border-accent/30 shadow-[0_10px_35px_rgb(20_28_105_/_0.05)]"}`}><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-black">{item.title}</h2><time className="mt-1 block text-xs text-foreground/60">{formatDate(item.createdAt)}</time></div>{!item.readAt ? <span className="size-2 rounded-full bg-accent"><span className="sr-only">خوانده‌نشده</span></span> : null}</div><p className="mt-3 text-sm leading-7 text-foreground/58">{item.body}</p><div className="mt-4 flex gap-3 text-xs font-black">{safeUrl ? <Link className="text-accent" href={safeUrl}>مشاهده جزئیات</Link> : null}{!item.readAt ? <button className="text-foreground/60" onClick={() => void markRead(item.id)} type="button">علامت‌گذاری خوانده‌شده</button> : null}</div></li>; })}</ul> : <div className="mt-8 rounded-3xl border border-dashed p-12 text-center text-sm text-foreground/60">اعلانی برای نمایش وجود ندارد.</div>}{message ? <p aria-live="polite" className="mt-5 rounded-xl bg-overlay p-3 text-sm">{message}</p> : null}</div>;
}
