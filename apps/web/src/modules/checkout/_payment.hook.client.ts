"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { match } from "ts-pattern";

import type { StatusMessageState } from "@/shared/ui";

import { useCart } from "@/modules/carts";
import { singleFlight } from "@/shared/lib";
import { browserApi, readableApiError } from "@/shared/lib/client";

import { type ConfirmedOrder, newPaymentIntent, type PaymentIntent, placeAndPay } from "./_place-and-pay.service";

type CheckoutPaymentOptions = {
  /** What a press confirms now; null while the address or the shipping method is missing. */
  confirmed: ConfirmedOrder | null;
  /** Shows the new amounts after a refused total. The pay action stays pending until it settles. */
  onPriceChanged: (refused: ConfirmedOrder) => Promise<void>;
  setMessage: (message: null | StatusMessageState) => void;
};

/** The pay action: one order and one gateway visit per confirmation, however often the button is pressed. */
export function useCheckoutPayment({ confirmed, onPriceChanged, setMessage }: CheckoutPaymentOptions) {
  const { refreshCart } = useCart();
  const [pending, setPending] = useState(false);
  /** The order that waits for its payment after the gateway did not open; the panel links to it and locks the choices. */
  const [unpaidOrderId, setUnpaidOrderId] = useState<null | number | string>(null);
  const intent = useRef<PaymentIntent | null>(null);

  const resetCheckoutIntent = useCallback(() => {
    intent.current = null;
    setUnpaidOrderId(null);
  }, []);

  async function pay() {
    if (confirmed === null) {
      setMessage({ text: "نشانی و روش ارسال را انتخاب کنید.", tone: "danger" });

      return;
    }
    setPending(true);
    setMessage(null);
    try {
      intent.current ??= newPaymentIntent();
      const step = await placeAndPay(browserApi, intent.current, confirmed, () => void refreshCart());

      await match(step)
        // The button stays pending while the browser leaves the page.
        .with({ kind: "redirect" }, ({ url }) => window.location.assign(url))
        .with({ kind: "payment-not-started" }, ({ orderId }) => {
          setUnpaidOrderId(orderId);
          setMessage({
            text: "سفارش شما ثبت شد، اما درگاه پرداخت باز نشد. دوباره پرداخت را بزنید یا بعداً از صفحهٔ سفارش پرداخت کنید.",
            tone: "warning",
          });
          setPending(false);
        })
        .with({ kind: "price-changed" }, async () => {
          await onPriceChanged(confirmed);
          setPending(false);
        })
        .exhaustive();
    } catch (error) {
      setMessage({ text: readableApiError(error), tone: "danger" });
      setPending(false);
    }
  }

  // One single-flight wrapper per mounted panel, created on the first press: a double
  // press shares one placeOrder and one createAttempt call. payRef points at the latest pay.
  const payRef = useRef(pay);
  useEffect(() => {
    payRef.current = pay;
  });
  const payFlight = useRef<(() => Promise<void>) | null>(null);
  const payOnce = () => {
    payFlight.current ??= singleFlight(() => payRef.current());

    return payFlight.current();
  };

  return { payOnce, pending, resetCheckoutIntent, unpaidOrderId };
}
