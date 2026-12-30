"use client";

import Link from "next/link";
import { match } from "ts-pattern";

import type { LegalLink } from "@/modules/content/features";

import { SectionHeader } from "@/shared/ui";

import type { CheckoutState } from "./_state.types";

import { CheckoutAddressOptions } from "./_address-options.comp.client";
import { CheckoutItemsReview } from "./_items-review.comp";
import { CheckoutNotice } from "./_notice.comp";
import { CheckoutPaymentSummary } from "./_payment-summary.comp.client";
import { CheckoutShippingOptions } from "./_shipping-options.comp.client";
import { useCheckoutPanel } from "./panel.feature.client";

export function CheckoutPanel({
  initial,
  legalLinks,
}: {
  initial: CheckoutState;
  legalLinks: ReadonlyArray<LegalLink>;
}) {
  const { address, can, cart, discount, failure, isLoading, isPending, isPreviewPending, notice, pay, preview, reload, shipping, unpaidOrderId, waitingOrderId } =
    useCheckoutPanel(initial);

  if (isLoading)
    return (
      <div className="rounded-surface bg-overlay h-96 motion-safe:animate-pulse" />
    );
  if (cart.items.length === 0 && waitingOrderId !== null)
    return (
      <CheckoutNotice
        actionHref={`/profile/orders/${waitingOrderId}`}
        actionLabel="دیدن سفارش"
        message="اگر هنوز پرداخت نکرده‌اید، از صفحهٔ سفارش پرداخت کنید."
        title="سفارش شما ثبت شده است"
      />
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
  if (failure)
    return match(failure)
      .with({ kind: "conflict" }, ({ message }) => (
        <CheckoutNotice
          actionHref="/cart"
          actionLabel="بازگشت به سبد خرید"
          message={message}
          title="پیش‌نمایش سفارش آماده نشد"
        />
      ))
      .with({ kind: "failed" }, ({ message }) => (
        <CheckoutNotice
          actionLabel="تلاش دوباره"
          message={message}
          onAction={() => void reload()}
          title="پیش‌نمایش سفارش آماده نشد"
        />
      ))
      .exhaustive();
  if (address.options.length === 0)
    return (
      <CheckoutNotice
        actionHref="/profile/addresses"
        actionLabel="افزودن نشانی"
        message="برای محاسبه ارسال و ثبت سفارش، ابتدا یک نشانی به حساب خود اضافه کنید."
        title="نشانی تحویل ثبت نشده است"
      />
    );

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
            addresses={address.options}
            isDisabled={!can.choose}
            onChange={address.choose}
            value={address.id}
          />
        </section>

        <section className="rounded-surface bg-surface-secondary p-5 md:p-7">
          <SectionHeader step={2} title="روش ارسال" />
          <CheckoutShippingOptions
            isDisabled={!can.choose}
            methods={preview.availableShippingMethods}
            onChange={shipping.choose}
            value={shipping.id}
          />
        </section>

        <CheckoutItemsReview cart={cart} isEditable={can.choose} />
      </div>

      <CheckoutPaymentSummary
        canChoose={can.choose}
        canPay={can.pay}
        discount={discount}
        isPending={isPending}
        isPreviewPending={isPreviewPending}
        legalLinks={legalLinks}
        message={notice}
        onPay={pay}
        preview={preview}
        shippingPaymentMode={shipping.selected?.paymentMode ?? null}
        unpaidOrderId={unpaidOrderId}
      />
    </div>
  );
}
