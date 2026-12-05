import type { ReactNode } from "react";

import { cn } from "@heroui/styles";

export type EmptyStateProps = {
  action?: ReactNode;
  className?: string;
  description?: ReactNode;
  /** A decorative icon; it is hidden from assistive technology. */
  icon?: ReactNode;
  title: string;
  /** Heading level for the title, so the state fits the page outline. */
  titleAs?: "h1" | "h2" | "h3";
};

export function EmptyState({
  action,
  className,
  description,
  icon,
  title,
  titleAs: Title = "h2",
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "bg-surface rounded-card grid content-center justify-items-center gap-3 border border-dashed p-block text-center",
        className,
      )}
    >
      {icon ? (
        <span
          aria-hidden="true"
          className="bg-accent/10 text-accent mb-1 grid size-16 place-items-center rounded-full"
        >
          {icon}
        </span>
      ) : null}
      <Title className="type-section-title text-balance">{title}</Title>
      {description ? <p className="type-body text-muted max-w-md">{description}</p> : null}
      {action ? <div className="mt-3 flex max-w-full flex-wrap justify-center gap-inline">{action}</div> : null}
    </div>
  );
}
