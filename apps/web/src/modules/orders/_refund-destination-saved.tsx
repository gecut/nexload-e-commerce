"use client";

import { useEffect, useRef } from "react";

import { StatusMessage } from "@/shared/ui/status-message";

const SAVED_TITLE = "اطلاعات حساب ثبت شد";

/**
 * Replaces the refund destination form after a successful submit. It takes
 * focus once on mount, so focus does not drop to the page body when the form
 * unmounts and a screen reader reads the result.
 */
export function RefundDestinationSaved() {
  const region = useRef<HTMLDivElement>(null);

  useEffect(() => {
    region.current?.focus();
  }, []);

  return (
    // A named group: taking focus, it reads its name, then its text.
    <div
      aria-label={SAVED_TITLE}
      className="outline-none"
      ref={region}
      role="group"
      tabIndex={-1}
    >
      <StatusMessage isLiveRegion={false} title={SAVED_TITLE} tone="success">
        بازگشت وجه پس از بررسی واحد مالی به همین حساب واریز می‌شود.
      </StatusMessage>
    </div>
  );
}
