import type { ReactNode } from "react";

import { Alert } from "@heroui/react";
import { match } from "ts-pattern";

export type StatusMessageTone = "danger" | "info" | "success" | "warning";

/** The message and its tone, kept together in the caller's own state. */
export type StatusMessageState = { text: string; tone: StatusMessageTone };

export type StatusMessageProps = {
  children: ReactNode;
  className?: string;
  /**
   * `false` drops the message's own live role, for a message placed inside an
   * always-mounted live container (`StatusRegion`) that announces it once.
   */
  isLiveRegion?: boolean;
  /** An optional heading shown above the text. */
  title?: string;
  /** The heading's id, so a container can name itself by it. */
  titleId?: string;
  tone: StatusMessageTone;
};

/**
 * An inline message with a live region. The caller always passes the tone;
 * `danger` interrupts as an alert, the other tones are announced politely.
 * A message mounted together with its text may not be announced by every
 * screen reader; a message that appears after an action belongs in
 * `StatusRegion`, whose live containers stay mounted.
 */
export function StatusMessage({
  children,
  className,
  isLiveRegion = true,
  title,
  titleId,
  tone,
}: StatusMessageProps) {
  const status = match(tone)
    .with("danger", () => "danger" as const)
    .with("info", () => "accent" as const)
    .with("success", () => "success" as const)
    .with("warning", () => "warning" as const)
    .exhaustive();
  const live = !isLiveRegion
    ? {}
    : tone === "danger"
      ? { role: "alert" }
      : { "aria-live": "polite" as const, role: "status" };

  return (
    <Alert className={className} status={status} {...live}>
      <Alert.Content>
        {title ? <Alert.Title id={titleId}>{title}</Alert.Title> : null}
        <Alert.Description>{children}</Alert.Description>
      </Alert.Content>
    </Alert>
  );
}
