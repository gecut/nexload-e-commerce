import { Card } from "@heroui/react";
import { match } from "ts-pattern";

import { AccountStatusChip, AccountSurface } from "@/modules/account";
import { formatDate } from "@/shared/lib";
import { Money } from "@/shared/ui";

import type { OrderDetail } from "./_api.types";

export type OrderRefund = OrderDetail["refunds"][number];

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
                <AccountStatusChip status={status.color}>{status.label}</AccountStatusChip>
              </li>
            );
          })}
        </ul>
      </Card.Content>
    </AccountSurface>
  );
}
