"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { match } from "ts-pattern";

import type { Notice } from "@/shared/lib";

import { useCart } from "@/modules/carts/features";
import { browserApi, onPageShown, readableApiError } from "@/shared/lib/client";

import { type ConfirmedOrder, newPaymentIntent, type PaymentIntent, placeAndPay } from "./_place-and-pay.service";

type CheckoutPaymentOptions = {
  /** What a press confirms now; null while the address or the shipping method is missing. */
  confirmed: ConfirmedOrder | null;
  /** Shows the new amounts after a refused total. The pay action stays pending until it settles. */
  onPriceChanged: (refused: ConfirmedOrder) => Promise<void>;
  /** Must be stable. */
  setMessage: (message: null | Notice) => void;
};

/** The pay action: one order and one gateway visit per confirmation, however often the button is pressed. */
export function useCheckoutPayment({ confirmed, onPriceChanged, setMessage }: CheckoutPaymentOptions) {
  const { refreshCart } = useCart();
  const [pending, setPending] = useState(false);
  /** The order that waits for its payment; the panel links to it and locks the choices. */
  const [unpaidOrderId, setUnpaidOrderId] = useState<null | number | string>(null);
  const intent = useRef<PaymentIntent | null>(null);
  // A ref beside `pending`, because two presses can come before the page is drawn again.
  const stage = useRef<"idle" | "leaving" | "paying">("idle");

  const settle = useCallback(() => {
    stage.current = "idle";
    setPending(false);
  }, []);

  // The way back from the gateway: the visitor may find this page as it was left, still pending.
  useEffect(() => {
    function comeBack() {
      const orderId = intent.current?.placedOrderId ?? null;

      if (stage.current !== "leaving" || orderId === null) return;
      settle();
      setUnpaidOrderId(orderId);
      setMessage({
        text: "سفارش شما ثبت شده است. اگر هنوز پرداخت نکرده‌اید، دوباره پرداخت را بزنید یا از صفحهٔ سفارش پرداخت کنید.",
        tone: "warning",
      });
    }
    // The visitor was on another page of the shop when the gateway opened, so the event passed while this page was hidden.
    comeBack();

    return onPageShown((isRestored) => {
      if (isRestored) comeBack();
    });
  }, [setMessage, settle]);

  /** True while a payment is on its way and once the order is placed: its address, method and code stay. */
  const isLocked = () => stage.current !== "idle" || (intent.current?.placedOrderId ?? null) !== null;

  /** After another choice; never while the choices are locked, or the same goods could be ordered twice. */
  function resetCheckoutIntent() {
    intent.current = null;
  }

  async function pay() {
    if (stage.current !== "idle") return;
    if (confirmed === null) {
      setMessage({ text: "نشانی و روش ارسال را انتخاب کنید.", tone: "danger" });

      return;
    }
    stage.current = "paying";
    setPending(true);
    setMessage(null);
    try {
      intent.current ??= newPaymentIntent();
      const step = await placeAndPay(browserApi, intent.current, confirmed, () => void refreshCart());

      await match(step)
        // The button stays pending while the browser leaves the page.
        .with({ kind: "redirect" }, ({ url }) => {
          stage.current = "leaving";
          window.location.assign(url);
        })
        .with({ kind: "payment-not-started" }, ({ orderId }) => {
          setUnpaidOrderId(orderId);
          setMessage({
            text: "سفارش شما ثبت شد، اما درگاه پرداخت باز نشد. دوباره پرداخت را بزنید یا بعداً از صفحهٔ سفارش پرداخت کنید.",
            tone: "warning",
          });
          settle();
        })
        .with({ kind: "payment-refused" }, ({ orderId }) => {
          setUnpaidOrderId(orderId);
          setMessage({
            text: "سفارش شما ثبت شده است، اما اکنون نمی‌توان آن را پرداخت کرد. وضعیت پرداخت را در صفحهٔ سفارش ببینید.",
            tone: "warning",
          });
          settle();
        })
        .with({ kind: "price-changed" }, async () => {
          await onPriceChanged(confirmed);
          settle();
        })
        .exhaustive();
    } catch (error) {
      setMessage({ text: readableApiError(error), tone: "danger" });
      settle();
    }
  }

  return { isLocked, pay, pending, resetCheckoutIntent, unpaidOrderId };
}
