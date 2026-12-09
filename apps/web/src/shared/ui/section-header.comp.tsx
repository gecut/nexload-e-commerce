import type { ReactNode } from "react";

import { cn } from "@heroui/styles";
import { match } from "ts-pattern";

import { formatNumber } from "@/shared/lib";

export type SectionHeaderProps = {
  actions?: ReactNode;
  align?: "center" | "start";
  className?: string;
  description?: ReactNode;
  /** The heading id, for the section's `aria-labelledby`. */
  id?: string;
  /** A numbered step of a task page (checkout): drawn as a filled accent mark before the title. */
  step?: number;
  title: string;
  /** `large` steps the title up one type step from lg, for a section that leads the page. */
  size?: "default" | "large";
  /** `inverse` sits on a filled band: the text inherits the band's foreground. */
  tone?: "default" | "inverse";
};

export function SectionHeader({
  actions,
  align = "start",
  className,
  description,
  id,
  size = "default",
  step,
  title,
  tone = "default",
}: SectionHeaderProps) {
  const layoutClass = match(align)
    .with("start", () => "items-end justify-between")
    .with("center", () => "flex-col items-center text-center")
    .exhaustive();
  const descriptionClass = match(tone)
    .with("default", () => "text-muted")
    .with("inverse", () => "")
    .exhaustive();

  return (
    <div className={cn("flex flex-wrap gap-4", layoutClass, className)}>
      <div className="max-w-2xl min-w-0">
        <h2
          className={cn(
            "type-section-title flex items-center gap-3 text-balance",
            size === "large" && "lg:type-page-title",
          )}
          id={id}
        >
          {step === undefined ? null : (
            <span
              aria-hidden="true"
              className="bg-accent text-accent-foreground type-label grid size-8 shrink-0 place-items-center rounded-full tabular-nums"
            >
              {formatNumber(step)}
            </span>
          )}
          {step === undefined ? title : <span>{title}</span>}
        </h2>
        {description ? (
          <p className={cn("type-body mt-2", descriptionClass)}>
            {description}
          </p>
        ) : null}
      </div>
      {actions}
    </div>
  );
}
