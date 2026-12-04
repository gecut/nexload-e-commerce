"use client";

import { Alert, Card } from "@heroui/react";
import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";
import { useRef, useState } from "react";

import { AccountAsyncState, AccountEmptyState, AccountPageHeader, AccountSurface, ProfilePagination, StatusChip } from "@/modules/profile";
import { api, readableApiError } from "@/shared/lib/api.client";
import { formatMoney } from "@/shared/lib/format";

import { orderStatusLabels } from "./order-status";

type Result = Awaited<ReturnType<typeof api.orders.list>>;

function statusColor(status: keyof typeof orderStatusLabels): "danger" | "default" | "success" | "warning" {
  if (status === "paid" || status === "delivered") return "success";
  if (status === "cancelled" || status === "expired") return "danger";
  if (status === "pending-payment") return "warning";

  return "default";
}

export function OrdersPage({ initial }: { initial: Result }) {
  // `null` while a later page loads; page 1 comes from the server.
  const [result, setResult] = useState<Result | null>(initial);
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState<string | null>(null);
  // Only the latest request may set the list, so a slow earlier page never replaces a later one.
  const latestRequest = useRef(0);

  async function showPage(nextPage: number) {
    const request = ++latestRequest.current;
    setResult(null);
    setPage(nextPage);
    try {
      const next = await api.orders.list({ page: nextPage, pageSize: 10 });

      if (request === latestRequest.current) setResult(next);
    } catch (error) {
      if (request === latestRequest.current) setMessage(readableApiError(error));
    }
  }

  if (!result) return <AccountAsyncState message={message} />;

  return <div className="grid gap-6"><AccountPageHeader description="وضعیت هر سفارش از سیستم اصلی فروشگاه خوانده می‌شود." eyebrow="تاریخچه خرید" title="سفارش‌های من" />{message ? <Alert status="danger"><Alert.Content><Alert.Description>{message}</Alert.Description></Alert.Content></Alert> : null}{result.items.length > 0 ? <ul className="grid gap-3">{result.items.map((order) => <li key={String(order.id)}><Link href={`/profile/orders/${order.id}`}><AccountSurface className="transition-colors hover:border-accent"><Card.Content className="grid gap-4 sm:grid-cols-[1fr_auto_auto_auto] sm:items-center"><div><p className="text-xs text-muted">شماره سفارش</p><p className="mt-1 font-black" dir="ltr">#{String(order.id)}</p></div><StatusChip status={statusColor(order.status)}>{orderStatusLabels[order.status]}</StatusChip><div className="sm:text-end"><p className="text-xs text-muted">مبلغ نهایی</p><p className="mt-1 font-black">{formatMoney(order.finalAmount)}</p></div><ArrowLeftIcon className="size-5 text-accent" /></Card.Content></AccountSurface></Link></li>)}</ul> : <AccountEmptyState action={<Link className="inline-flex rounded-lg bg-accent px-4 py-3 text-sm font-bold text-accent-foreground" href="/shop">شروع خرید</Link>} description="سفارش‌های ثبت‌شدهٔ شما در اینجا نمایش داده می‌شوند." title="هنوز سفارشی ثبت نشده است" />}<ProfilePagination currentPage={page} onPageChange={(nextPage) => void showPage(nextPage)} totalPages={result.totalPages} /></div>;
}
