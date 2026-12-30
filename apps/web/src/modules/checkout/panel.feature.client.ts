"use client";

import { useCallback, useRef, useState } from "react";
import { match } from "ts-pattern";

import type { Notice } from "@/shared/lib";

import { browserApi, readableApiError, useVisitEvent } from "@/shared/lib/client";

import type { ConfirmedOrder } from "./_place-and-pay.service";
import type { CheckoutAddress, CheckoutCart, CheckoutPreview, CheckoutPreviewFailure, CheckoutState } from "./_state.types";

import { useCheckoutPayment } from "./_payment.feature.client";
import { previewFailure } from "./_preview-failure.util";
import { readCheckoutState, resolveCheckoutState } from "./_state.service";

const danger = (text: string): Notice => ({ text, tone: "danger" });

export type CheckoutPanelFeature = ReturnType<typeof useCheckoutPanel>;

/** The checkout: the address, the way of sending, a discount code, the amounts for them, and the payment. */
export function useCheckoutPanel(initial: CheckoutState) {
  const [addresses, setAddresses] = useState<CheckoutAddress[]>(
    initial.addresses,
  );
  const [cart, setCart] = useState<CheckoutCart>(initial.cart);
  const [preview, setPreview] = useState<CheckoutPreview | null>(
    initial.preview,
  );
  const [loadFailure, setLoadFailure] = useState(initial.previewFailure);
  const [addressId, setAddressId] = useState(initial.addressId);
  const [shippingMethodId, setShippingMethodId] = useState(
    initial.shippingMethodId,
  );
  const [discountInput, setDiscountInput] = useState("");
  const [appliedDiscountCode, setAppliedDiscountCode] = useState<
    string | undefined
  >();
  const [loading, setLoading] = useState(false);
  const [previewPending, setPreviewPending] = useState(false);
  const [message, setMessage] = useState<Notice | null>(null);
  const [discountError, setDiscountError] = useState<string | undefined>();
  const [discountNotice, setDiscountNotice] = useState<string | null>(null);
  const previewRequest = useRef(0);

  const applyCheckoutState = useCallback((state: CheckoutState) => {
    setAddressId(state.addressId);
    setAddresses(state.addresses);
    setCart(state.cart);
    setPreview(state.preview);
    setLoadFailure(state.previewFailure);
    setShippingMethodId(state.shippingMethodId);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setMessage(null);
    // The first state is priced without a code, so a code of before is no longer applied.
    setAppliedDiscountCode(undefined);
    setDiscountNotice(null);
    try {
      applyCheckoutState(await resolveCheckoutState(browserApi));
    } catch (error) {
      setMessage(danger(readableApiError(error)));
    } finally {
      setLoading(false);
    }
  }, [applyCheckoutState]);

  /**
   * One preview call for the new selection. The server falls back to its first method when the
   * requested one does not serve the address, and the panel takes its selection from the answer.
   * Without `nextDiscountCode` the applied code stays; null takes it off.
   * With `requireAppliedDiscount`, a preview whose code was not applied is returned but not shown.
   */
  async function updatePreview(
    nextAddressId: string,
    nextShippingId: string,
    nextDiscountCode: null | string = appliedDiscountCode ?? null,
    { requireAppliedDiscount = false } = {},
  ): Promise<CheckoutPreview | null> {
    const selectedAddress = addresses.find(
      (item) => String(item.id) === nextAddressId,
    );

    if (!selectedAddress) return null;
    const requestId = ++previewRequest.current;
    setPreviewPending(true);
    setMessage(null);
    try {
      const knownShipping = preview?.availableShippingMethods.find(
        (item) => String(item.id) === nextShippingId,
      );
      const nextState = await readCheckoutState(browserApi, {
        addressId: selectedAddress.id,
        ...(nextDiscountCode ? { discountCode: nextDiscountCode } : {}),
        ...(knownShipping ? { shippingMethodId: knownShipping.id } : {}),
      });

      if (requestId !== previewRequest.current) return null;
      if (
        requireAppliedDiscount &&
        nextState.preview?.discountResult.status !== "applied"
      )
        return nextState.preview;
      applyCheckoutState(nextState);

      return nextState.preview;
    } catch (error) {
      if (requestId === previewRequest.current) {
        // A new code the preview rejects keeps the last valid preview and marks only the field.
        const failure = previewFailure(error, {
          isNewDiscountCode: requireAppliedDiscount && Boolean(nextDiscountCode),
        });
        match(failure.target)
          .with("discount", () => setDiscountError(failure.text))
          .with("page", () => setMessage(danger(failure.text)))
          .exhaustive();
      }

      return null;
    } finally {
      if (requestId === previewRequest.current) setPreviewPending(false);
    }
  }

  const discountAction = !appliedDiscountCode ? "apply" : discountInput.trim() === appliedDiscountCode ? "remove" : "change";

  /** Applies the code in the field, or takes the applied one off when the field still holds it. */
  async function submitDiscount() {
    setDiscountError(undefined);
    setDiscountNotice(null);
    const code = discountAction === "remove" ? undefined : discountInput.trim() || undefined;
    const nextPreview = await updatePreview(addressId, shippingMethodId, code ?? null, {
      requireAppliedDiscount: Boolean(code),
    });

    if (!nextPreview) return;
    if (code && nextPreview.discountResult.status !== "applied") {
      setDiscountError("این کد برای سبد فعلی قابل استفاده نیست.");

      return;
    }
    resetCheckoutIntent();
    setAppliedDiscountCode(code);
    setDiscountInput(code ?? "");
    setDiscountNotice(code ? "کد تخفیف اعمال شد." : "کد تخفیف حذف شد.");
  }

  /** After a refused total: the new amounts for the same choices. The customer reads them and presses pay again. */
  async function showNewAmounts({ addressId, discountCode, shippingMethodId }: ConfirmedOrder) {
    // The pay button is already pending; disabling it as well would drop the keyboard focus from it.
    const requestId = ++previewRequest.current;

    try {
      const nextState = await readCheckoutState(browserApi, {
        addressId,
        ...(discountCode ? { discountCode } : {}),
        shippingMethodId,
      });

      if (requestId !== previewRequest.current) return;
      applyCheckoutState(nextState);
      if (discountCode && nextState.preview?.discountResult.status !== "applied") {
        setAppliedDiscountCode(undefined);
        setDiscountNotice(null);
      }
      setMessage({
        text: "مبلغ سفارش تغییر کرده است و هنوز سفارشی ثبت نشده است. مبلغ تازه را ببینید و دوباره تأیید کنید.",
        tone: "warning",
      });
    } catch {
      // The API client logged the failure. The old amount must not stay payable, so the panel gives way to a retry.
      setPreview(null);
      setLoadFailure({
        kind: "failed",
        message: "مبلغ سفارش تغییر کرده است، اما مبلغ تازه خوانده نشد. هنوز سفارشی ثبت نشده است.",
      });
    } finally {
      if (requestId === previewRequest.current) setPreviewPending(false);
    }
  }

  const selectedAddress = addresses.find((item) => String(item.id) === addressId);
  const selectedShipping = preview?.availableShippingMethods.find((item) => String(item.id) === shippingMethodId);
  const { payOnce, pending, resetCheckoutIntent, unpaidOrderId } = useCheckoutPayment({
    confirmed: preview && selectedAddress && selectedShipping
      ? {
          addressId: selectedAddress.id,
          ...(appliedDiscountCode ? { discountCode: appliedDiscountCode } : {}),
          expectedTotal: preview.finalAmount,
          shippingMethodId: selectedShipping.id,
        }
      : null,
    onPriceChanged: showNewAmounts,
    setMessage,
  });

  // The goods alone: the total with delivery is not known before there is an address.
  useVisitEvent(
    cart.items.length === 0
      ? null
      : {
          amount: cart.subtotal,
          itemCount: cart.items.reduce((count, item) => count + item.quantity, 0),
          name: "begin-checkout",
        },
  );

  function chooseAddress(nextId: string) {
    setAddressId(nextId);
    resetCheckoutIntent();
    void updatePreview(nextId, shippingMethodId);
  }

  function chooseShipping(nextId: string) {
    setShippingMethodId(nextId);
    resetCheckoutIntent();
    void updatePreview(addressId, nextId);
  }

  /** Why there are no amounts to show. A conflict cannot be read away: the cart has to change. */
  function failureNow(): Omit<CheckoutPreviewFailure, "message"> & { message: null | string } {
    if (loadFailure?.kind === "conflict") return loadFailure;

    return { kind: "failed", message: message?.text ?? loadFailure?.message ?? null };
  }

  return {
    address: { choose: chooseAddress, id: addressId, options: addresses },
    can: {
      // The placed order keeps its address, method and code, and its cart is gone, so no new preview can be read.
      choose: unpaidOrderId === null,
      // Zero methods for the chosen address leave no method: another address brings one.
      pay: !previewPending && selectedShipping !== undefined,
    },
    cart,
    discount: {
      /** What `submit` does with the code in the field. */
      action: discountAction,
      error: discountError,
      input: discountInput,
      notice: discountNotice,
      setInput: (value: string) => {
        setDiscountInput(value);
        setDiscountError(undefined);
      },
      submit: submitDiscount,
    },
    /** The whole checkout is read again. */
    isLoading: loading,
    /** A payment is on its way; it stays so while the browser leaves for the gateway. */
    isPending: pending,
    /** The amounts for a new choice are on their way. */
    isPreviewPending: previewPending,
    notice: message,
    pay: payOnce,
    reload: load,
    shipping: { choose: chooseShipping, id: shippingMethodId, selected: selectedShipping },
    /** The placed order whose payment did not start. */
    unpaidOrderId,
    // Either the amounts, or why there are none.
    ...(preview ? { failure: null, preview } : { failure: failureNow(), preview: null }),
  };
}
