"use client";

import { ORPCError } from "@orpc/client";
import { useRef, useState } from "react";
import { match } from "ts-pattern";

import type { Notice } from "@/shared/lib";

import { discountStep, useCart } from "@/modules/carts/features";
import { browserApi, readableApiError, useVisitEvent } from "@/shared/lib/client";

import type { ConfirmedOrder } from "./_place-and-pay.service";
import type { CheckoutAddress, CheckoutCart, CheckoutPreview, CheckoutPreviewFailure, CheckoutState } from "./_state.types";

import { useCheckoutPayment } from "./_payment.feature.client";
import { previewFailure } from "./_preview-failure.util";
import { emptyCheckoutState, readCheckoutState, resolveCheckoutState } from "./_state.service";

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
  /** What is being read: the whole checkout, or the amounts for a new choice. */
  const [reading, setReading] = useState<"all" | "amounts" | null>(null);
  const [message, setMessage] = useState<Notice | null>(null);
  const [discountError, setDiscountError] = useState<string | undefined>();
  const [discountNotice, setDiscountNotice] = useState<string | null>(null);
  const [waitingOrderId, setWaitingOrderId] = useState(initial.waitingOrderId);
  const { refreshCart } = useCart();
  const lastRead = useRef(0);
  // A ref beside `reading`, because a press can come before the page is drawn again.
  const isReading = useRef(false);

  function applyCheckoutState(state: CheckoutState) {
    setAddressId(state.addressId);
    setAddresses(state.addresses);
    setCart(state.cart);
    setPreview(state.preview);
    setLoadFailure(state.previewFailure);
    setShippingMethodId(state.shippingMethodId);
    setWaitingOrderId(state.waitingOrderId);
  }

  /**
   * Shows the empty cart when that is why the shop refused. The cart may have become an order: in another tab, or by a
   * press to pay whose answer was lost. False when the refusal is about something else.
   */
  async function showEmptiedCart(error: unknown, isLast: () => boolean = () => true): Promise<boolean> {
    if (!(error instanceof ORPCError) || error.code !== "CONFLICT") return false;
    try {
      const nextCart = await browserApi.cart.get({});

      if (nextCart.items.length > 0) return false;
      // The rest of the shop still shows the ordered goods, and the next add would count on top of them.
      void refreshCart();
      const state = await emptyCheckoutState(browserApi, nextCart);

      if (isLast()) applyCheckoutState(state);

      return true;
    } catch {
      // The API client logged the failure; the refusal itself is told then.
      return false;
    }
  }

  /** The last read wins: the answer to an earlier one is dropped, and only the last one ends the waiting. */
  function beginRead(what: "all" | "amounts") {
    const id = ++lastRead.current;
    const isLast = () => id === lastRead.current;

    isReading.current = true;
    setReading(what);

    return {
      end: () => {
        if (!isLast()) return;
        isReading.current = false;
        setReading(null);
      },
      isLast,
    };
  }

  async function load() {
    if (isLocked()) return;
    const read = beginRead("all");

    setMessage(null);
    // The first state is priced without a code, so a code of before is no longer applied.
    setAppliedDiscountCode(undefined);
    setDiscountNotice(null);
    try {
      const state = await resolveCheckoutState(browserApi);

      if (read.isLast()) applyCheckoutState(state);
    } catch (error) {
      if (read.isLast()) setMessage(danger(readableApiError(error)));
    } finally {
      read.end();
    }
  }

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
    const read = beginRead("amounts");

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

      if (!read.isLast()) return null;
      if (
        requireAppliedDiscount &&
        nextState.preview?.discountResult.status !== "applied"
      )
        return nextState.preview;
      applyCheckoutState(nextState);

      return nextState.preview;
    } catch (error) {
      if (!(await showEmptiedCart(error, read.isLast)) && read.isLast()) {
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
      read.end();
    }
  }

  const { action: discountAction, canSubmit: hasDiscountStep, code: nextDiscountCode } = discountStep(discountInput, appliedDiscountCode ?? null);

  /** Applies the code in the field, or takes the applied one off when the field is empty or still holds it. */
  async function submitDiscount() {
    if (isLocked() || isReading.current || !hasDiscountStep) return;
    setDiscountError(undefined);
    setDiscountNotice(null);
    const code = nextDiscountCode ?? undefined;
    const nextPreview = await updatePreview(addressId, shippingMethodId, nextDiscountCode, {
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
    // Not a `beginRead`: the pay button is already pending, and disabling it as well would drop the keyboard focus from it.
    // No other read can come between, because the choices are locked and a payment waits for a read on its way.
    try {
      const nextState = await readCheckoutState(browserApi, {
        addressId,
        ...(discountCode ? { discountCode } : {}),
        shippingMethodId,
      });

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
    }
  }

  const selectedAddress = addresses.find((item) => String(item.id) === addressId);
  const selectedShipping = preview?.availableShippingMethods.find((item) => String(item.id) === shippingMethodId);
  const { isLocked, isPending, pay, resetCheckoutIntent, unpaidOrderId } = useCheckoutPayment({
    confirmed: preview && selectedAddress && selectedShipping
      ? {
          addressId: selectedAddress.id,
          ...(appliedDiscountCode ? { discountCode: appliedDiscountCode } : {}),
          expectedTotal: preview.finalAmount,
          shippingMethodId: selectedShipping.id,
        }
      : null,
    onPriceChanged: showNewAmounts,
    onRefused: showEmptiedCart,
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

  // The placed order keeps its address, method and code, and its cart is gone, so no new preview can be read.
  const canChoose = !isPending && unpaidOrderId === null;

  /** The amounts on the page may belong to an earlier choice while new ones are read, so nothing is paid then. */
  async function payShownAmount() {
    if (!isReading.current) await pay();
  }

  function chooseAddress(nextId: string) {
    if (isLocked()) return;
    setAddressId(nextId);
    resetCheckoutIntent();
    void updatePreview(nextId, shippingMethodId);
  }

  function chooseShipping(nextId: string) {
    if (isLocked()) return;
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
      /** False from the press to pay until the shop refused it, and for good once the order is placed. */
      choose: canChoose,
      // Zero methods for the chosen address leave no method: another address brings one. It stays true while a payment is
      // on its way: `isPending` says that, and a button that is disabled loses the focus.
      pay: reading === null && selectedShipping !== undefined,
    },
    cart,
    discount: {
      /** What `submit` does with the code in the field. */
      action: discountAction,
      /** False also when there is no code to apply or to take off. */
      canSubmit: canChoose && reading === null && hasDiscountStep,
      error: discountError,
      input: discountInput,
      notice: discountNotice,
      setInput: (value: string) => {
        if (isLocked()) return;
        setDiscountInput(value);
        setDiscountError(undefined);
      },
      submit: submitDiscount,
    },
    /** The whole checkout is read again. */
    isLoading: reading === "all",
    /** A payment is on its way; it stays so while the browser leaves for the gateway. */
    isPending,
    /** The amounts for a new choice are on their way. */
    isPreviewPending: reading === "amounts",
    notice: message,
    pay: payShownAmount,
    reload: load,
    shipping: { choose: chooseShipping, id: shippingMethodId, selected: selectedShipping },
    /** The placed order whose payment did not start. */
    unpaidOrderId,
    /** With an empty cart: the order that waits for its payment, because the cart may have become that order. */
    waitingOrderId,
    // Either the amounts, or why there are none.
    ...(preview ? { failure: null, preview } : { failure: failureNow(), preview: null }),
  };
}
