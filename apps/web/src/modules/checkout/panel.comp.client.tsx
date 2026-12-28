"use client";

import Link from "next/link";
import { match, P } from "ts-pattern";

import type { LegalLink } from "@/modules/content/client";

import { useVisitEvent } from "@/shared/lib/client";
import { SectionHeader } from "@/shared/ui";

import type { CheckoutState } from "./_state.service";

import { CheckoutAddressOptions } from "./_address-options.comp.client";
import { CheckoutItemsReview } from "./_items-review.comp";
import { CheckoutNotice } from "./_notice.comp";
import { useCheckoutPanelState } from "./_panel-state.hook.client";
import { CheckoutPaymentSummary } from "./_payment-summary.comp";
import { CheckoutShippingOptions } from "./_shipping-options.comp.client";

export function CheckoutPanel({
  initial,
  legalLinks,
}: {
  initial: CheckoutState;
  legalLinks: ReadonlyArray<LegalLink>;
}) {
  const {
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
    unpaidOrderId,
    updatePreview,
  } = useCheckoutPanelState(initial);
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

  if (loading)
    return (
      <div className="rounded-surface bg-overlay h-96 motion-safe:animate-pulse" />
    );
  if (cart.items.length === 0)
    return (
      <CheckoutNotice
        actionHref="/shop"
        actionLabel="رفتن به فروشگاه"
        message="پیش از تسویه، محصول موردنظر را به سبد اضافه کنید."
        title="سبد خرید شما خالی است"
      />
    );
  // A failed preview carries no addresses, so it is explained before the missing-address notice.
  if (!preview)
    return match(loadFailure)
      .with({ kind: "conflict" }, (failure) => (
        <CheckoutNotice
          actionHref="/cart"
          actionLabel="بازگشت به سبد خرید"
          message={failure.message}
          title="پیش‌نمایش سفارش آماده نشد"
        />
      ))
      .with(P.union(null, { kind: "failed" }), (failure) => (
        <CheckoutNotice
          actionLabel="تلاش دوباره"
          message={message?.text ?? failure?.message ?? null}
          onAction={() => void load()}
          title="پیش‌نمایش سفارش آماده نشد"
        />
      ))
      .exhaustive();
  if (addresses.length === 0)
    return (
      <CheckoutNotice
        actionHref="/profile/addresses"
        actionLabel="افزودن نشانی"
        message="برای محاسبه ارسال و ثبت سفارش، ابتدا یک نشانی به حساب خود اضافه کنید."
        title="نشانی تحویل ثبت نشده است"
      />
    );
  // Zero methods for the chosen address leave this undefined: the shipping section shows why, and
  // the pay button stays disabled until another address brings a method.
  const selectedShippingMethod = preview.availableShippingMethods.find(
    (item) => String(item.id) === shippingMethodId,
  );

  // The placed order keeps its address, method and code, and its cart is gone, so no new preview can be read.
  const isOrderPlaced = unpaidOrderId !== null;

  return (
    <div className="gap-block grid items-start lg:grid-cols-[1.25fr_.75fr]">
      {/* min-w-0 and grid-cols-1 keep a long truncated item title from widening */}
      {/* the column; otherwise the two tracks stop filling the row. */}
      <div className="grid min-w-0 grid-cols-1 gap-6">
        <section className="rounded-surface bg-surface-secondary p-5 md:p-7">
          <SectionHeader
            actions={
              <Link
                className="type-label text-accent min-h-control-sm inline-flex items-center"
                href="/profile/addresses"
              >
                مدیریت نشانی‌ها
              </Link>
            }
            step={1}
            title="نشانی تحویل"
          />
          <CheckoutAddressOptions
            addresses={addresses}
            isDisabled={isOrderPlaced}
            onChange={(nextId) => {
              setAddressId(nextId);
              resetCheckoutIntent();
              void updatePreview(nextId, shippingMethodId);
            }}
            value={addressId}
          />
        </section>

        <section className="rounded-surface bg-surface-secondary p-5 md:p-7">
          <SectionHeader step={2} title="روش ارسال" />
          <CheckoutShippingOptions
            isDisabled={isOrderPlaced}
            methods={preview.availableShippingMethods}
            onChange={(nextId) => {
              setShippingMethodId(nextId);
              resetCheckoutIntent();
              void updatePreview(addressId, nextId);
            }}
            value={shippingMethodId}
          />
        </section>

        <CheckoutItemsReview cart={cart} isEditable={!isOrderPlaced} />
      </div>

      <CheckoutPaymentSummary
        appliedDiscountCode={appliedDiscountCode}
        discountError={discountError}
        discountInput={discountInput}
        discountNotice={discountNotice}
        legalLinks={legalLinks}
        message={message}
        onApplyDiscount={applyDiscount}
        onDiscountInputChange={(value) => {
          setDiscountInput(value);
          setDiscountError(undefined);
        }}
        onPay={payOnce}
        pending={pending}
        preview={preview}
        previewPending={previewPending}
        selectedShippingMethod={selectedShippingMethod}
        unpaidOrderId={unpaidOrderId}
      />
    </div>
  );
}
