import type { ReactNode, Ref } from "react";

import { cn } from "@heroui/styles";
import { match } from "ts-pattern";

export type PageHeaderProps = {
  actions?: ReactNode;
  className?: string;
  description?: ReactNode;
  id?: string;
  /** `display` is the hero headline of a landing surface; at most one per page. */
  size?: "display" | "page";
  title: string;
  /** Makes the title a script-only focus target and receives it. */
  titleRef?: Ref<HTMLHeadingElement>;
};

export function PageHeader({
  actions,
  className,
  description,
  id,
  size = "page",
  title,
  titleRef,
}: PageHeaderProps) {
  const titleClass = match(size)
    .with("page", () => "type-page-title")
    .with("display", () => "type-display")
    .exhaustive();

  return (
    <header
      className={cn(
        "flex flex-wrap items-end justify-between gap-4",
        className,
      )}
    >
      <div className="max-w-3xl min-w-0">
        <h1
          className={cn(titleClass, "text-balance")}
          id={id}
          ref={titleRef}
          tabIndex={titleRef ? -1 : undefined}
        >
          {title}
        </h1>
        {description ? (
          <p className="type-body text-muted mt-2 max-w-2xl">{description}</p>
        ) : null}
      </div>
      {actions}
    </header>
  );
}
