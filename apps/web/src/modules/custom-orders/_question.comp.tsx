import type { ReactNode } from "react";

import { cn } from "@heroui/styles";

import { StatusRegion } from "@/shared/ui";

export type CustomOrderQuestionProps = {
  children: ReactNode;
  className?: string;
  error?: string;
  /** A short muted line under the title: how many to pick, or what the choice implies. */
  hint?: string;
  title: string;
};

/**
 * One question of a wizard step: its title, its options at the full width of its column, and its
 * error. The step spaces questions apart; inside, the title sits close to what it asks about.
 */
export function CustomOrderQuestion({ children, className, error, hint, title }: CustomOrderQuestionProps) {
  return (
    <div className={cn("grid content-start gap-3", className)} data-invalid-field={error ? "" : undefined}>
      <div className="grid gap-1">
        <h3 className="font-semibold">{title}</h3>
        {hint ? <p className="type-caption text-muted">{hint}</p> : null}
      </div>
      {children}
      <StatusRegion message={error ? { text: error, tone: "danger" } : null} />
    </div>
  );
}
