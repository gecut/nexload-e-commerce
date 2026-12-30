"use client";

import { refundDestinationInputSchema } from "@repo/contracts/refund-destination";
import { useState } from "react";

import type { Notice } from "@/shared/lib";

import { browserApi, readableApiError } from "@/shared/lib/client";

import type { OrderDetail, OrderRefund } from "./_api.types";
import type { RefundDestinationFieldErrors } from "./_refund-destination-errors.util";

import { refundDestinationFieldErrors } from "./_refund-destination-errors.util";

type DestinationKind = "sheba" | "cardNumber";

export type RefundDestinationOptions = {
  onSubmitted: () => Promise<void>;
  orderId: OrderDetail["id"];
  refunds: OrderRefund[];
};

function isDestinationKind(value: string): value is DestinationKind {
  return value === "sheba" || value === "cardNumber";
}

/** The account that the first pending refund without a destination should be paid to. */
export function useOrderRefundDestination({ onSubmitted, orderId, refunds }: RefundDestinationOptions) {
  const [kind, setKind] = useState<DestinationKind>("sheba");
  const [value, setValue] = useState("");
  const [holderName, setHolderName] = useState("");
  const [errors, setErrors] = useState<RefundDestinationFieldErrors>({});
  const [notice, setNotice] = useState<Notice | null>(null);
  const [isPending, setPending] = useState(false);
  const refund = refunds.find((item) => item.status === "pending" && !item.hasDestination);

  async function submit() {
    if (!refund || isPending) return;
    const parsed = refundDestinationInputSchema.safeParse({ holderName, [kind]: value });

    if (!parsed.success) {
      setErrors(refundDestinationFieldErrors(parsed.error.issues));

      return;
    }
    setErrors({});
    setNotice(null);
    setPending(true);
    try {
      await browserApi.orders.submitRefundDestination({ ...parsed.data, orderId, refundId: refund.id });
      await onSubmitted();
    } catch (error) {
      setNotice({ text: readableApiError(error), tone: "danger" });
    } finally {
      setPending(false);
    }
  }

  return {
    errors,
    /** How the refund is paid, to read before the form is filled in. */
    explanation: "برای بازگشت وجه، شماره شبا یا شماره کارت حساب خود را وارد کنید. بازگشت وجه به‌صورت دستی و توسط واحد مالی انجام می‌شود. شماره شبا ترجیح داده می‌شود.",
    /** A refund waits for an account. */
    isNeeded: refund !== undefined,
    isPending,
    notice,
    setHolderName,
    setKind: (next: string) => {
      if (!isDestinationKind(next)) return;
      setKind(next);
      setErrors({});
    },
    setValue,
    submit,
    values: { holderName, kind, value },
  };
}
