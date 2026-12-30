"use client";

import { CheckCircle } from "@solar-icons/react-perf/category/ui/Linear";

import { AccountAsyncState } from "@/modules/account";
import {
  EmptyState,
  LinkButton,
  PageHeader,
  Pagination,
  StatusMessage,
} from "@/shared/ui";

import type { OrderPage } from "./_api.types";

import { OrderListRow } from "./_list-row.comp";
import { useOrderList } from "./list.feature.client";

export function OrdersPage({ initial }: { initial: OrderPage }) {
  const { focusRefFor, message, needsSignIn, page, result, showPage } = useOrderList(initial);

  if (!result) {
    return (
      <AccountAsyncState focusRef={focusRefFor("status")} message={message} needsSignIn={needsSignIn} />
    );
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        className="pb-2"
        description="وضعیت و جزئیات سفارش‌هایتان را اینجا ببینید."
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
          icon={<CheckCircle className="size-8" />}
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
