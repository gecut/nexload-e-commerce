import { Chip } from "@heroui/react";
import { match } from "ts-pattern";

import {
  type CustomOrderStatus,
  customOrderStatusLabels,
  customOrderStatusTone,
} from "./status.util";

export type CustomOrderStatusChipProps = {
  status: CustomOrderStatus;
};

export function CustomOrderStatusChip({ status }: CustomOrderStatusChipProps) {
  const color = match(customOrderStatusTone(status))
    .with("success", () => "success" as const)
    .with("danger", () => "danger" as const)
    .with("warning", () => "warning" as const)
    .with("neutral", () => "default" as const)
    .exhaustive();

  return (
    <Chip color={color} size="sm" variant="soft">
      <Chip.Label>{customOrderStatusLabels[status]}</Chip.Label>
    </Chip>
  );
}
