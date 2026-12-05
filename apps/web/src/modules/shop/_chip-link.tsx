import type { ChipProps } from "@heroui/react";
import type { ReactNode } from "react";

import { Chip } from "@heroui/react";
import Link from "next/link";

export type ChipLinkProps = {
  children: ReactNode;
  chipClassName?: string;
  color?: ChipProps["color"];
  href: string;
  variant?: ChipProps["variant"];
};

/**
 * A small chip that links to a catalog listing. The link box, not the
 * chip, carries the control size, so the chip keeps its look while the
 * touch target reaches 44 px.
 */
export function ChipLink({ children, chipClassName, color, href, variant }: ChipLinkProps) {
  return (
    <Link
      className="min-h-control-sm min-w-control-sm inline-flex items-center justify-center transition-opacity hover:opacity-85"
      href={href}
    >
      <Chip className={chipClassName} color={color} size="sm" variant={variant}>
        <Chip.Label>{children}</Chip.Label>
      </Chip>
    </Link>
  );
}
