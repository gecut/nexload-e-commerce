"use client";

import { CheckCircle as CheckIcon } from "@solar-icons/react-perf/category/ui/Linear";

import { AccountAsyncState } from "@/modules/profile";
import { ordersPageSize } from "@/shared/config/page-sizes";
import { api } from "@/shared/lib/api.client";
import { usePagedList } from "@/shared/lib/use-paged-list";
import { EmptyState } from "@/shared/ui/empty-state";
import { LinkButton } from "@/shared/ui/link-button";
import { PageHeader } from "@/shared/ui/page-header";
import { Pagination } from "@/shared/ui/pagination";
import { StatusMessage } from "@/shared/ui/status-message";

import type { OrderPage } from "./_order-types";

import { OrderListRow } from "./_order-list-row";

export function OrdersPage({ initial }: { initial: OrderPage }) {
  // Page 1 comes from the server.
  const { focusRefFor, message, page, result, showPage } = usePagedList(
    initial,
    (nextPage) => api.orders.list({ page: nextPage, pageSize: ordersPageSize }),
  );

  if (!result) {
    return <AccountAsyncState focusRef={focusRefFor("status")} message={message} />;
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        className="pb-2"
        description="وضعیت هر سفارش از سیستم اصلی فروشگاه خوانده می‌شود."
        eyebrow="تاریخچه خرید"
        title="سفارش‌های من"
        titleRef={focusRefFor("heading")}
      />
      {message ? <StatusMessage tone="danger">{message}</StatusMessage> : null}
      {result.items.length > 0 ? (
        <ul
          aria-label="فهرست سفارش‌ها"
          className="grid gap-3"
          ref={focusRefFor("list")}
          tabIndex={-1}
        >
          {result.items.map((order) => (
            <li key={String(order.id)}>
              <OrderListRow order={order} />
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
