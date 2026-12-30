"use client";

import { useCallback, useRef, useState } from "react";

import type { Notice } from "@/shared/lib";

import { browserApi, readableApiError } from "@/shared/lib/client";

import type { OrderDetail } from "./_api.types";

/** One order of the customer: paying it, cancelling it and reading it again. */
export function useOrderDetail(initial: OrderDetail) {
  const orderId = initial.id;
  const [order, setOrder] = useState(initial);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [paymentError, setPaymentError] = useState<null | string>(null);
  const [reason, setReason] = useState("");
  const [isPending, setPending] = useState(false);
  const [isRefundDestinationSaved, setRefundDestinationSaved] = useState(false);
  const paymentKey = useRef<string | null>(null);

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
      pay: order.availableActions.includes("pay"),
      submitRefundDestination: order.availableActions.includes("submit-refund-destination"),
    },
    /** `canRun`: the reason says something. */
    cancel: { canRun: !isPending && reason.trim().length >= 3, reason, run: cancel, setReason },
    /** A payment or a cancellation is on its way. */
    isPending,
    notice,
    order,
    pay: { error: paymentError, run: pay },
    refresh,
    refundDestination: {
      isSaved: isRefundDestinationSaved,
      /** After the form of the destination was sent. */
      saved: async () => {
        setRefundDestinationSaved(true);
        await refresh();
      },
    },
  };
}
