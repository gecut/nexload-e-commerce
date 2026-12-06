"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { match } from "ts-pattern";

import { singleFlight } from "@/shared/lib";
import { browserApi, readableApiError } from "@/shared/lib/client";

import { previewFailure } from "./_preview-failure.util";
import {
  type CheckoutAddress,
  type CheckoutCart,
  type CheckoutPreview,
  type CheckoutState,
  checkoutStateFrom,
  resolveCheckoutState,
} from "./_state.service";

export function useCheckoutPanelState(initial: CheckoutState) {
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
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [discountError, setDiscountError] = useState<string | undefined>();
  const [discountNotice, setDiscountNotice] = useState<string | null>(null);
  const orderKey = useRef<string | null>(null);
  const paymentKey = useRef<string | null>(null);
  const placedOrderId = useRef<string | number | null>(null);
  const previewRequest = useRef(0);

  const resetCheckoutIntent = useCallback(() => {
    orderKey.current = null;
    paymentKey.current = null;
    placedOrderId.current = null;
  }, []);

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
    try {
      applyCheckoutState(await resolveCheckoutState(browserApi));
    } catch (error) {
      setMessage(readableApiError(error));
    } finally {
      setLoading(false);
    }
  }, [applyCheckoutState]);

  /**
   * One preview call for the new selection. The server falls back to its first method when the
   * requested one does not serve the address, and the panel takes its selection from the answer.
   * With `requireAppliedDiscount`, a preview whose code was not applied is returned but not shown.
   */
  async function updatePreview(
    nextAddressId: string,
    nextShippingId: string,
    nextDiscountCode = appliedDiscountCode,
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
      const nextPreview = await browserApi.checkout.preview({
        addressId: selectedAddress.id,
        ...(nextDiscountCode ? { discountCode: nextDiscountCode } : {}),
        ...(knownShipping ? { shippingMethodId: knownShipping.id } : {}),
      });

      if (requestId !== previewRequest.current) return null;
      if (
        requireAppliedDiscount &&
        nextPreview.discountResult.status !== "applied"
      )
        return nextPreview;
      applyCheckoutState(checkoutStateFrom(cart, nextPreview));

      return nextPreview;
    } catch (error) {
      if (requestId === previewRequest.current) {
        // A new code the preview rejects keeps the last valid preview and marks only the field.
        const failure = previewFailure(error, {
          isNewDiscountCode: requireAppliedDiscount && Boolean(nextDiscountCode),
        });
        match(failure.target)
          .with("discount", () => setDiscountError(failure.text))
          .with("page", () => setMessage(failure.text))
          .exhaustive();
      }

      return null;
    } finally {
      if (requestId === previewRequest.current) setPreviewPending(false);
    }
  }

  async function applyDiscount(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDiscountError(undefined);
    setDiscountNotice(null);
    const normalizedInput = discountInput.trim();
    const removingAppliedCode = Boolean(
      appliedDiscountCode && normalizedInput === appliedDiscountCode,
    );
    const code = removingAppliedCode ? undefined : normalizedInput || undefined;
    const nextPreview = await updatePreview(addressId, shippingMethodId, code, {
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

  async function pay() {
    const selectedAddress = addresses.find(
      (item) => String(item.id) === addressId,
    );
    const selectedShipping = preview?.availableShippingMethods.find(
      (item) => String(item.id) === shippingMethodId,
    );

    if (!selectedAddress || !selectedShipping) {
      setMessage("نشانی و روش ارسال را انتخاب کنید.");

      return;
    }
    setPending(true);
    setMessage(null);
    try {
      orderKey.current ??= crypto.randomUUID();
      paymentKey.current ??= crypto.randomUUID();
      if (placedOrderId.current === null) {
        const order = await browserApi.checkout.placeOrder({
          addressId: selectedAddress.id,
          ...(appliedDiscountCode ? { discountCode: appliedDiscountCode } : {}),
          idempotencyKey: orderKey.current,
          shippingMethodId: selectedShipping.id,
        });
        placedOrderId.current = order.id;
      }
      const attempt = await browserApi.payments.createAttempt({
        idempotencyKey: paymentKey.current,
        orderId: placedOrderId.current,
      });
      window.location.assign(attempt.redirectUrl);
    } catch (error) {
      setMessage(readableApiError(error));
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

  return {
    addressId,
    addresses,
    appliedDiscountCode,
    applyDiscount,
    cart,
    discountError,
    discountInput,
    discountNotice,
    load,
    loadFailure,
    loading,
    message,
    payOnce,
    pending,
    preview,
    previewPending,
    resetCheckoutIntent,
    setAddressId,
    setDiscountError,
    setDiscountInput,
    setShippingMethodId,
    shippingMethodId,
    updatePreview,
  };
}
