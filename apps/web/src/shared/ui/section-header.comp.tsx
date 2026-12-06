import type { ReactNode } from "react";

import { cn } from "@heroui/styles";
import { match } from "ts-pattern";

export type SectionHeaderProps = {
  actions?: ReactNode;
  align?: "center" | "start";
  className?: string;
  description?: ReactNode;
  eyebrow?: string;
  /** The heading id, for the section's `aria-labelledby`. */
  id?: string;
  title: string;
  /** `inverse` sits on a filled band: the text inherits the band's foreground. */
  tone?: "default" | "inverse";
};

export function SectionHeader({
  actions,
  align = "start",
  className,
  description,
  eyebrow,
  id,
  title,
  tone = "default",
}: SectionHeaderProps) {
  const layoutClass = match(align)
    .with("start", () => "items-end justify-between")
    .with("center", () => "flex-col items-center text-center")
    .exhaustive();
  const { descriptionClass, eyebrowClass } = match(tone)
    .with("default", () => ({ descriptionClass: "text-muted", eyebrowClass: "text-accent" }))
    .with("inverse", () => ({ descriptionClass: "", eyebrowClass: "" }))
    .exhaustive();

  return (
    <div className={cn("flex flex-wrap gap-4", layoutClass, className)}>
      <div className="min-w-0 max-w-2xl">
        {eyebrow ? <p className={cn("type-label", eyebrowClass)}>{eyebrow}</p> : null}
        <h2 className={cn("type-section-title text-balance", eyebrow && "mt-1")} id={id}>
          {title}
        </h2>
        {description ? <p className={cn("type-body mt-2", descriptionClass)}>{description}</p> : null}
      </div>
      {actions}
    </div>
  );
}
