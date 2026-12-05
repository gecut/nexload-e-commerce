"use client";

import { Alert, Card } from "@heroui/react";
import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { CheckCircle as CheckIcon } from "@solar-icons/react-perf/category/ui/Linear";
import Link from "next/link";

import {
  AccountAsyncState,
  AccountSurface,
  StatusChip,
} from "@/modules/profile";
import { ordersPageSize } from "@/shared/config/page-sizes";
import { api } from "@/shared/lib/api.client";
import { formatMoney } from "@/shared/lib/format";
import { usePagedList } from "@/shared/lib/use-paged-list";
import { EmptyState } from "@/shared/ui/empty-state";
import { LinkButton } from "@/shared/ui/link-button";
import { PageHeader } from "@/shared/ui/page-header";
import { Pagination } from "@/shared/ui/pagination";

import { orderStatusLabels } from "./order-status";

type Result = Awaited<ReturnType<typeof api.orders.list>>;

function statusColor(
  status: keyof typeof orderStatusLabels,
): "danger" | "default" | "success" | "warning" {
  if (status === "paid" || status === "delivered") return "success";
  if (status === "cancelled" || status === "expired") return "danger";
  if (status === "pending-payment") return "warning";

  return "default";
}

export function OrdersPage({ initial }: { initial: Result }) {
  // Page 1 comes from the server.
  const { message, page, result, showPage } = usePagedList(
    initial,
    (nextPage) => api.orders.list({ page: nextPage, pageSize: ordersPageSize }),
  );

  if (!result) return <AccountAsyncState message={message} />;

  return (
    <div className="grid gap-6">
      <PageHeader
        className="pb-2"
        description="وضعیت هر سفارش از سیستم اصلی فروشگاه خوانده می‌شود."
        eyebrow="تاریخچه خرید"
        title="سفارش‌های من"
      />
      {message ? (
        <Alert status="danger">
          <Alert.Content>
            <Alert.Description>{message}</Alert.Description>
          </Alert.Content>
        </Alert>
      ) : null}
      {result.items.length > 0 ? (
        <ul className="grid gap-3">
          {result.items.map((order) => (
            <li key={String(order.id)}>
              <Link href={`/profile/orders/${order.id}`}>
                <AccountSurface className="hover:border-accent transition-colors">
                  <Card.Content className="grid gap-4 sm:grid-cols-[1fr_auto_auto_auto] sm:items-center">
                    <div>
                      <p className="type-caption text-muted">شماره سفارش</p>
                      <p className="mt-1 font-semibold" dir="ltr">
                        #{String(order.id)}
                      </p>
                    </div>
                    <StatusChip status={statusColor(order.status)}>
                      {orderStatusLabels[order.status]}
                    </StatusChip>
                    <div className="sm:text-end">
                      <p className="type-caption text-muted">مبلغ نهایی</p>
                      <p className="mt-1 font-semibold">
                        {formatMoney(order.finalAmount)}
                      </p>
                    </div>
                    <ArrowLeftIcon className="text-accent size-5" />
                  </Card.Content>
                </AccountSurface>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          action={
            <LinkButton href="/shop" size="lg">
              شروع خرید
            </LinkButton>
          }
          icon={<CheckIcon className="size-8" />}
          description="سفارش‌های ثبت‌شدهٔ شما در اینجا نمایش داده می‌شوند."
          title="هنوز سفارشی ثبت نشده است"
        />
      )}
      <Pagination
        className="mt-8"
        currentPage={page}
        onPageChange={(nextPage) => void showPage(nextPage)}
        totalPages={result.totalPages}
      />
    </div>
  );
}
