import { Chip } from "@heroui/react";

export function AccountStatusChip({
  children,
  status,
}: {
  children: React.ReactNode;
  status: "danger" | "default" | "success" | "warning";
}) {
  const color = status === "default" ? "default" : status;

  return (
    <Chip color={color} size="sm" variant="soft">
      <Chip.Label>{children}</Chip.Label>
    </Chip>
  );
}
