"use client";

import { useCallback, useRef, useState } from "react";
import { match } from "ts-pattern";

import type { Notice } from "@/shared/lib";

import { useCart } from "@/modules/carts/features";
import { usePaymentVisit } from "@/modules/orders/features";
import { browserApi, readableApiError } from "@/shared/lib/client";

import { type ConfirmedOrder, newPaymentIntent, type PaymentIntent, placeAndPay } from "./_place-and-pay.service";

type CheckoutPaymentOptions = {
  /** What a press confirms now; null while the address or the shipping method is missing. */
  confirmed: ConfirmedOrder | null;
  /** Shows the new amounts after a refused total. The pay action stays pending until it settles. */
  onPriceChanged: (refused: ConfirmedOrder) => Promise<void>;
  /** An order that could not be placed. True when the page explains it itself, so no message is needed. */
  onRefused: (error: unknown) => Promise<boolean>;
  /** Must be stable. */
  setMessage: (message: null | Notice) => void;
};

/** The pay action: one order and one gateway visit per confirmation, however often the button is pressed. */
export function useCheckoutPayment({ confirmed, onPriceChanged, onRefused, setMessage }: CheckoutPaymentOptions) {
  const { refreshCart } = useCart();
  /** The order that waits for its payment; the panel links to it and locks the choices. */
  const [unpaidOrderId, setUnpaidOrderId] = useState<null | number | string>(null);
  const intent = useRef<PaymentIntent | null>(null);

  const comeBack = useCallback(() => {
    setUnpaidOrderId(intent.current?.placedOrderId ?? null);
    setMessage({
      text: "سفارش شما ثبت شده است. اگر هنوز پرداخت نکرده‌اید، دوباره پرداخت را بزنید یا از صفحهٔ سفارش پرداخت کنید.",
      tone: "warning",
    });
  }, [setMessage]);
  const { begin, end, isBusy, isPending, leaveFor } = usePaymentVisit(comeBack);

  /** True while a payment is on its way and once the order is placed: its address, method and code stay. */
  const isLocked = () => isBusy() || (intent.current?.placedOrderId ?? null) !== null;

  /** After another choice; never while the choices are locked, or the same goods could be ordered twice. */
  function resetCheckoutIntent() {
    intent.current = null;
  }

  async function pay() {
    if (isBusy()) return;
    if (confirmed === null) {
      setMessage({ text: "نشانی و روش ارسال را انتخاب کنید.", tone: "danger" });

      return;
    }
    begin();
    setMessage(null);
    try {
      intent.current ??= newPaymentIntent();
      const step = await placeAndPay(browserApi, intent.current, confirmed, () => void refreshCart());

      await match(step)
        // The button stays pending while the browser leaves the page.
        .with({ kind: "redirect" }, ({ url }) => leaveFor(url))
        .with({ kind: "payment-not-started" }, ({ orderId }) => {
          setUnpaidOrderId(orderId);
          setMessage({
            text: "سفارش شما ثبت شد، اما درگاه پرداخت باز نشد. دوباره پرداخت را بزنید یا بعداً از صفحهٔ سفارش پرداخت کنید.",
            tone: "warning",
          });
          end();
        })
        .with({ kind: "payment-refused" }, ({ orderId }) => {
          setUnpaidOrderId(orderId);
          setMessage({
            text: "سفارش شما ثبت شده است، اما اکنون نمی‌توان آن را پرداخت کرد. وضعیت پرداخت را در صفحهٔ سفارش ببینید.",
            tone: "warning",
          });
          end();
        })
        .with({ kind: "price-changed" }, async () => {
          await onPriceChanged(confirmed);
          end();
        })
        .exhaustive();
    } catch (error) {
      if (!(await onRefused(error))) setMessage({ text: readableApiError(error), tone: "danger" });
      end();
    }
  }

  return { isLocked, isPending, pay, resetCheckoutIntent, unpaidOrderId };
}
