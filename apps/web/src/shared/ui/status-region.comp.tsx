import type { StatusMessageState } from "./status-message.comp";

import { StatusMessage } from "./status-message.comp";

export type StatusRegionProps = {
  className?: string;
  /** The message to announce; `null` leaves both containers empty. */
  message: StatusMessageState | null;
};

/**
 * Two always-mounted live containers for a message that appears after an
 * action: `danger` text is inserted into the alert container, the other tones
 * into the polite status container. Text inserted into a container that is
 * already in the page is announced reliably; the message inside carries no
 * live role of its own, so it is announced once.
 */
export function StatusRegion({ className, message }: StatusRegionProps) {
  const isDanger = message?.tone === "danger";
  const content = message ? (
    <StatusMessage isLiveRegion={false} tone={message.tone}>
      {message.text}
    </StatusMessage>
  ) : null;

  return (
    <div className={className}>
      <div role="alert">{isDanger ? content : null}</div>
      <div aria-live="polite" role="status">
        {isDanger ? null : content}
      </div>
    </div>
  );
}
