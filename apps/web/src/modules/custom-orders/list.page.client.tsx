"use client";

import type { InferContractRouterOutputs } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

import { Card } from "@heroui/react";
import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { CheckCircle as CheckCircleIcon } from "@solar-icons/react-perf/category/ui/Linear";
import Link from "next/link";

import { AccountAsyncState, AccountSurface } from "@/modules/account";
import { formatDate, formatNumber, ordersPageSize } from "@/shared/lib";
import { browserApi, usePagedList } from "@/shared/lib/client";
import {
  CodeText,
  EmptyState,
  LinkButton,
  Money,
  PageHeader,
  Pagination,
  StatusMessage,
} from "@/shared/ui";

import { CustomOrderStatusChip } from "./status-chip.comp";

type CustomOrderPage = InferContractRouterOutputs<ApiContract>["customOrders"]["listMine"];

export function CustomOrdersPage({ initial }: { initial: CustomOrderPage }) {
  const { focusRefFor, message, page, result, showPage } = usePagedList(
    initial,
    (nextPage) =>
      browserApi.customOrders.listMine({ page: nextPage, pageSize: ordersPageSize }),
  );

  if (!result) {
    return (
      <AccountAsyncState focusRef={focusRefFor("status")} message={message} />
    );
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        className="pb-2"
        description="سفارش‌های اختصاصی ثبت‌شده و وضعیت تولید آن‌ها."
        title="سفارش‌های اختصاصی"
        titleRef={focusRefFor("heading")}
      />
      {message ? <StatusMessage tone="danger">{message}</StatusMessage> : null}
      {result.items.length > 0 ? (
        <ul
          aria-label="فهرست سفارش‌های اختصاصی"
          className="grid gap-3"
          ref={focusRefFor("list")}
          tabIndex={-1}
        >
          {result.items.map((order) => (
            <li key={String(order.id)}>
              <Link href={`/profile/custom-orders/${order.id}`}>
                <AccountSurface className="pointer-fine:hover:bg-surface-secondary transition-colors">
                  <Card.Content className="grid gap-4 sm:grid-cols-[1fr_auto_auto_auto] sm:items-center">
                    <div className="min-w-0">
                      <p className="type-caption text-muted">شماره سفارش</p>
                      <p className="mt-1 font-semibold">
                        <CodeText>{order.number}</CodeText>
                      </p>
                      <p className="type-body mt-1 font-semibold break-words">
                        {order.modelTitle}
                      </p>
                      {/* A Persian comma, not a middle dot: `·` next to a Persian digit reads as the zero «۰». */}
                      <p className="type-caption text-muted mt-1">
                        {formatDate(order.createdAt)}، {formatNumber(order.totalQuantity)} عدد
                      </p>
                    </div>
                    <CustomOrderStatusChip status={order.status} />
                    <div className="sm:text-end">
                      <p className="type-caption text-muted">مبلغ سفارش</p>
                      <p className="mt-1 font-semibold tabular-nums">
                        <Money amount={order.orderTotal} />
                      </p>
                    </div>
                    <ArrowLeftIcon aria-hidden="true" className="text-accent size-5" />
                  </Card.Content>
                </AccountSurface>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          action={
            <LinkButton href="/custom-order" size="lg">
              شروع سفارش اختصاصی
            </LinkButton>
          }
          description="سفارش‌های اختصاصی شما پس از ثبت در اینجا نمایش داده می‌شوند."
          icon={<CheckCircleIcon className="size-8" />}
          title="هنوز سفارش اختصاصی ندارید"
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
