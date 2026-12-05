"use client";

import { Alert, Card } from "@heroui/react";
import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { CheckCircle as CheckIcon } from "@solar-icons/react-perf/category/ui/Linear";
import Link from "next/link";

import { AccountAsyncState, AccountSurface } from "@/modules/profile";
import { ordersPageSize } from "@/shared/config/page-sizes";
import { api } from "@/shared/lib/api.client";
import { usePagedList } from "@/shared/lib/use-paged-list";
import { CodeText } from "@/shared/ui/code-text";
import { EmptyState } from "@/shared/ui/empty-state";
import { LinkButton } from "@/shared/ui/link-button";
import { Money } from "@/shared/ui/money";
import { PageHeader } from "@/shared/ui/page-header";
import { Pagination } from "@/shared/ui/pagination";

import { OrderStatusChip } from "./order-status-chip";

type Result = Awaited<ReturnType<typeof api.orders.list>>;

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
                      <p className="mt-1 font-semibold">
                        <CodeText>#{String(order.id)}</CodeText>
                      </p>
                    </div>
                    <OrderStatusChip status={order.status} />
                    <div className="sm:text-end">
                      <p className="type-caption text-muted">مبلغ نهایی</p>
                      <p className="mt-1 font-semibold">
                        <Money amount={order.finalAmount} />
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
