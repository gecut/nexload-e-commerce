"use client";

import { useCallback, useRef, useState } from "react";

import type { Notice } from "@/shared/lib";

import { browserApi, readableApiError } from "@/shared/lib/client";

import type { OrderDetail } from "./_api.types";

import { cancelReasonError } from "./_cancel-reason.util";
import { orderPaymentNote } from "./_payment-note.util";
import { isPaymentRefused, startPayment } from "./payment-start.service";
import { usePaymentVisit } from "./payment-visit.feature.client";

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
  const [cancelRefusal, setCancelRefusal] = useState<null | string>(null);
  const [isRefundDestinationSaved, setRefundDestinationSaved] = useState(false);
  // One key for every try, so a payment that is still open is found again and not made twice.
  const payment = useRef<{ paymentKey: string } | null>(null);
  const canPay = order.availableActions.includes("pay");

  /** The order as it is now, or null when it could not be read. */
  const read = useCallback(async () => {
    try {
      const next = await browserApi.orders.detail({ orderId });

      setOrder(next);
      setNotice(null);

      return next;
    } catch (error) {
      setNotice({ text: readableApiError(error), tone: "danger" });

      return null;
    }
  }, [orderId]);
  const refresh = useCallback(async () => {
    await read();
  }, [read]);
  // The payment may have been made at the gateway, so the order is read again on the way back.
  const { begin: beginAction, end, isBusy, isPending, leaveFor } = usePaymentVisit(useCallback(() => void read(), [read]));

  /** One action at a time; false while another one is on its way. */
  function begin() {
    if (!beginAction()) return false;
    setNotice(null);
    setPaymentError(null);
    setCancelRefusal(null);

    return true;
  }

  /** Leads to the gateway, and stays pending on the way there. */
  async function pay() {
    if (!begin()) return;
    try {
      payment.current ??= { paymentKey: crypto.randomUUID() };
      leaveFor((await startPayment(browserApi, payment.current, orderId)).redirectUrl);
    } catch (error) {
      if (isPaymentRefused(error)) await explainRefusal();
      else setPaymentError(readableApiError(error));
      end();
    }
  }

  /** An order that cannot be paid any more says so in its note as soon as it is read again. */
  async function explainRefusal() {
    const now = await read();

    if (now?.availableActions.includes("pay") !== false) {
      setPaymentError("اکنون نمی‌توان این سفارش را پرداخت کرد. چند دقیقه بعد دوباره تلاش کنید.");
    }
  }

  async function readCancelled() {
    if (await read()) setNotice({ text: "سفارش لغو شد و موجودی اقلام بازگردانده شد.", tone: "success" });
    else setNotice({ text: "سفارش لغو شد، اما وضعیت تازهٔ آن خوانده نشد. صفحه را دوباره باز کنید.", tone: "warning" });
    end();
  }

  /** True as soon as the order is cancelled; the page reads it again after that. */
  async function cancel(): Promise<boolean> {
    if (isBusy()) return false;
    const wrongReason = cancelReasonError(reason);

    setReasonError(wrongReason);
    if (wrongReason || !begin()) return false;
    try {
      await browserApi.orders.cancel({ orderId, reason });
    } catch (error) {
      setCancelRefusal(readableApiError(error));
      end();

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
      /** Why the shop did not cancel the order. For the open question: a message on the page would stand behind it. */
      refusal: cancelRefusal,
      run: cancel,
      setReason: (next: string) => {
        setReasonError(null);
        setReason(next);
      },
      /** Call it when the question opens: what the last try left is gone, the written reason stays. */
      start: () => {
        setReasonError(null);
        setCancelRefusal(null);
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
