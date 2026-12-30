"use client";

import { useCallback, useRef, useState } from "react";

import type { Notice } from "@/shared/lib";

import { browserApi, readableApiError } from "@/shared/lib/client";

import type { OrderDetail } from "./_api.types";

import { cancelReasonError } from "./_cancel-reason.util";
import { orderPaymentNote } from "./_payment-note.util";

const refundDestinationSaved = {
  text: "بازگشت وجه پس از بررسی واحد مالی به همین حساب واریز می‌شود.",
  title: "اطلاعات حساب ثبت شد",
};

/** One order of the customer: paying it, cancelling it and reading it again. */
export function useOrderDetail(initial: OrderDetail) {
  const orderId = initial.id;
  const [order, setOrder] = useState(initial);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [paymentError, setPaymentError] = useState<null | string>(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<null | string>(null);
  const [isPending, setPending] = useState(false);
  const [isRefundDestinationSaved, setRefundDestinationSaved] = useState(false);
  const paymentKey = useRef<string | null>(null);
  const canPay = order.availableActions.includes("pay");

  const refresh = useCallback(async () => {
    try {
      setOrder(await browserApi.orders.detail({ orderId }));
      setNotice(null);
    } catch (error) {
      setNotice({ text: readableApiError(error), tone: "danger" });
    }
  }, [orderId]);

  function begin() {
    setPending(true);
    setNotice(null);
    setPaymentError(null);
  }

  /** Leads to the gateway, and stays pending on the way there. */
  async function pay() {
    if (isPending) return;
    begin();
    try {
      // One key for every try, so a payment that was made is found again and not made twice.
      paymentKey.current ??= crypto.randomUUID();
      const attempt = await browserApi.payments.createAttempt({ idempotencyKey: paymentKey.current, orderId });

      window.location.assign(attempt.redirectUrl);
    } catch (error) {
      setPaymentError(readableApiError(error));
      setPending(false);
    }
  }

  async function readCancelled() {
    await refresh();
    setNotice({ text: "سفارش لغو شد و موجودی اقلام بازگردانده شد.", tone: "success" });
    setPending(false);
  }

  /** True as soon as the order is cancelled; the page reads it again after that. */
  async function cancel(): Promise<boolean> {
    if (isPending) return false;
    const wrongReason = cancelReasonError(reason);

    setReasonError(wrongReason);
    if (wrongReason) return false;
    begin();
    try {
      await browserApi.orders.cancel({ orderId, reason });
    } catch (error) {
      setNotice({ text: readableApiError(error), tone: "danger" });
      setPending(false);

      return false;
    }
    setReason("");
    void readCancelled();

    return true;
  }

  return {
    can: {
      cancel: order.availableActions.includes("cancel"),
      /** The page of the receipt opens only for a paid order. */
      openReceipt: order.paidAt !== null,
      pay: canPay,
      submitRefundDestination: order.availableActions.includes("submit-refund-destination"),
    },
    cancel: {
      /** The reason is long enough and not too long. A press without that sends nothing, and `error` says why. */
      canRun: !isPending && cancelReasonError(reason) === null,
      error: reasonError,
      /** What a cancellation does, to read before the press. */
      explanation: "با تأیید شما، سفارش لغو و موجودی اقلام بازگردانده می‌شود.",
      reason,
      run: cancel,
      setReason: (next: string) => {
        setReasonError(null);
        setReason(next);
      },
    },
    /** A payment or a cancellation is on its way. */
    isPending,
    notice,
    order,
    pay: {
      error: paymentError,
      /** Why the order cannot be paid now; null while it can. */
      note: canPay ? null : orderPaymentNote(order.status),
      run: pay,
    },
    refresh,
    refundDestination: {
      /** What happens after the form of the destination was sent; null before that. */
      confirmation: isRefundDestinationSaved ? refundDestinationSaved : null,
      /** After the form of the destination was sent. */
      saved: async () => {
        setRefundDestinationSaved(true);
        await refresh();
      },
    },
  };
}
