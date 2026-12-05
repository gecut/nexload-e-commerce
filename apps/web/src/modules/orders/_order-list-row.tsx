import { Card } from "@heroui/react";
import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";

import { AccountSurface } from "@/modules/profile";
import { formatDate } from "@/shared/lib/format";
import { CodeText } from "@/shared/ui/code-text";
import { Money } from "@/shared/ui/money";

import type { OrderSummary } from "./_order-types";

import { OrderStatusChip } from "./order-status-chip";

export type OrderListRowProps = {
  order: Pick<
    OrderSummary,
    "createdAt" | "finalAmount" | "id" | "number" | "status"
  >;
};

/** One order in the customer's list: its number, date, final amount and status. */
export function OrderListRow({ order }: OrderListRowProps) {
  return (
    <Link href={`/profile/orders/${order.id}`}>
      <AccountSurface className="hover:border-accent transition-colors">
        <Card.Content className="grid gap-4 sm:grid-cols-[1fr_auto_auto_auto] sm:items-center">
          <div>
            <p className="type-caption text-muted">شماره سفارش</p>
            <p className="mt-1 font-semibold">
              <CodeText>{order.number}</CodeText>
            </p>
            <p className="type-caption text-muted mt-1">
              {formatDate(order.createdAt)}
            </p>
          </div>
          <OrderStatusChip status={order.status} />
          <div className="sm:text-end">
            <p className="type-caption text-muted">مبلغ نهایی</p>
            <p className="mt-1 font-semibold">
              <Money amount={order.finalAmount} />
            </p>
          </div>
          <ArrowLeftIcon aria-hidden="true" className="text-accent size-5" />
        </Card.Content>
      </AccountSurface>
    </Link>
  );
}
