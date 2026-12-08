import type { ReactNode } from "react";

export type AuthHeadingProps = {
  /** One muted line under the title; may hold an inline action. */
  description?: ReactNode;
  title: string;
};

/** The head of an auth form: the step's title and its one muted line. The brand panel carries the colour. */
export function AuthHeading({ description, title }: AuthHeadingProps) {
  return (
    <header className="grid gap-2">
      <h1 className="type-section-title text-foreground text-balance">
        {title}
      </h1>
      {description ? (
        <p className="type-body text-muted text-pretty">{description}</p>
      ) : null}
    </header>
  );
}
