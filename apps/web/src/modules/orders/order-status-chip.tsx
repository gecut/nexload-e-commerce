import { Chip } from "@heroui/react";
import { match } from "ts-pattern";

import {
  type OrderStatus,
  orderStatusLabels,
  orderStatusTone,
} from "./order-status";

export type OrderStatusChipProps = {
  status: OrderStatus;
};

export function OrderStatusChip({ status }: OrderStatusChipProps) {
  const color = match(orderStatusTone(status))
    .with("success", () => "success" as const)
    .with("danger", () => "danger" as const)
    .with("warning", () => "warning" as const)
    .with("neutral", () => "default" as const)
    .exhaustive();

  return (
    <Chip color={color} size="sm" variant="soft">
      <Chip.Label>{orderStatusLabels[status]}</Chip.Label>
    </Chip>
  );
}
