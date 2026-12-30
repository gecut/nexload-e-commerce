"use client";

import { useEffect, useId, useRef } from "react";

import { StatusMessage } from "@/shared/ui";

export type RefundDestinationSavedProps = { text: string; title: string };

/**
 * Replaces the refund destination form after a successful submit. It takes
 * focus once on mount, so focus does not drop to the page body when the form
 * unmounts and a screen reader reads the result.
 */
export function RefundDestinationSaved({ text, title }: RefundDestinationSavedProps) {
  const region = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    region.current?.focus();
  }, []);

  return (
    // A group named by the message title: taking focus, it reads the title
    // once, then the text.
    <div
      aria-labelledby={titleId}
      // The focus indicator follows the corners of the message inside.
      className="rounded-soft-lg"
      ref={region}
      role="group"
      tabIndex={-1}
    >
      <StatusMessage
        isLiveRegion={false}
        title={title}
        titleId={titleId}
        tone="success"
      >
        {text}
      </StatusMessage>
    </div>
  );
}
