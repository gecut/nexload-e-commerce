import type { ReactNode } from "react";

import { Alert } from "@heroui/react";
import { match } from "ts-pattern";

export type StatusMessageTone = "danger" | "info" | "success" | "warning";

/** The message and its tone, kept together in the caller's own state. */
export type StatusMessageState = { text: string; tone: StatusMessageTone };

export type StatusMessageProps = {
  children: ReactNode;
  className?: string;
  /** An optional heading shown above the text. */
  title?: string;
  tone: StatusMessageTone;
};

/**
 * An inline message with a live region. The caller always passes the tone;
 * `danger` interrupts as an alert, the other tones are announced politely.
 */
export function StatusMessage({
  children,
  className,
  title,
  tone,
}: StatusMessageProps) {
  const status = match(tone)
    .with("danger", () => "danger" as const)
    .with("info", () => "accent" as const)
    .with("success", () => "success" as const)
    .with("warning", () => "warning" as const)
    .exhaustive();
  const live =
    tone === "danger"
      ? { role: "alert" }
      : { "aria-live": "polite" as const, role: "status" };

  return (
    <Alert className={className} status={status} {...live}>
      <Alert.Content>
        {title ? <Alert.Title>{title}</Alert.Title> : null}
        <Alert.Description>{children}</Alert.Description>
      </Alert.Content>
    </Alert>
  );
}
