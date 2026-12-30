"use client";

import { useEffect, useRef } from "react";

import type { Notice } from "@/shared/lib";

import { LinkButton, StatusRegion } from "@/shared/ui";

export type CheckoutMessageProps = {
  message: null | Notice;
  /** The placed order whose payment did not start; the message leads to it. */
  unpaidOrderId: null | number | string;
};

/**
 * The answer to the last checkout action, above the pay button. A changed total and a payment that did not start
 * (`warning`) take the focus: the pay button dropped it while it was pending, and the customer must read them first.
 */
export function CheckoutMessage({ message, unpaidOrderId }: CheckoutMessageProps) {
  const region = useRef<HTMLDivElement>(null);
  const needsReading = message?.tone === "warning";

  useEffect(() => {
    if (needsReading) region.current?.focus();
  }, [message, needsReading]);

  return (
    <div ref={region} className="focus-visible:outline-accent rounded-soft mt-4 focus-visible:outline-2" tabIndex={-1}>
      <StatusRegion message={message} />
      {unpaidOrderId === null ? null : (
        <LinkButton
          className="mt-3 w-full"
          href={`/profile/orders/${encodeURIComponent(String(unpaidOrderId))}`}
          variant="secondary"
        >
          مشاهده سفارش
        </LinkButton>
      )}
    </div>
  );
}
