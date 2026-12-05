import { Card } from "@heroui/react";
import { match } from "ts-pattern";

import type { api } from "@/shared/lib/api.client";

import { AccountSurface, StatusChip } from "@/modules/profile";
import { formatDate } from "@/shared/lib/format";
import { Money } from "@/shared/ui/money";

export type OrderRefund = Awaited<
  ReturnType<typeof api.orders.detail>
>["refunds"][number];

function refundStatus(refund: OrderRefund): {
  color: "danger" | "success" | "warning";
  label: string;
} {
  return match(refund.status)
    .with("pending", () => ({
      color: "warning" as const,
      label: "در انتظار بازگشت وجه",
    }))
    .with("paid", () => ({
      color: "success" as const,
      label: `بازگشت وجه انجام شد${refund.transferredAt ? ` (${formatDate(refund.transferredAt)})` : ""}`,
    }))
    .with("rejected", () => ({ color: "danger" as const, label: "رد شد" }))
    .exhaustive();
}

/** The refunds of an order with their amount and status; renders nothing when there are none. */
export function RefundList({ refunds }: { refunds: OrderRefund[] }) {
  if (refunds.length === 0) return null;

  return (
    <AccountSurface>
      <Card.Header>
        <Card.Title>بازگشت وجه</Card.Title>
      </Card.Header>
      <Card.Content>
        <ul className="type-body grid gap-3">
          {refunds.map((refund) => {
            const status = refundStatus(refund);

            return (
              <li
                className="flex flex-wrap items-center justify-between gap-2"
                key={String(refund.id)}
              >
                <strong>
                  <Money amount={refund.amount ?? 0} />
                </strong>
                <StatusChip status={status.color}>{status.label}</StatusChip>
              </li>
            );
          })}
        </ul>
      </Card.Content>
    </AccountSurface>
  );
}
