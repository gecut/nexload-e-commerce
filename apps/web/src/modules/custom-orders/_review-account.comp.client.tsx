"use client";

import { Button } from "@heroui/react";
import { match } from "ts-pattern";

import type { CheckoutShippingOption } from "@/modules/checkout/client";
import type { LegalLink } from "@/modules/content/client";

import { InlineSignIn } from "@/modules/auth/client";
import { CheckoutAddressOptions, CheckoutLegalConsent, CheckoutShippingOptions } from "@/modules/checkout/client";
import { formatNumber } from "@/shared/lib";
import { LinkButton, StatusMessage, StatusRegion, SubmitButton } from "@/shared/ui";

import type { ReviewAccount, ReviewAddress } from "./_review-account.hook.client";

export type CustomOrderReviewAccountProps = {
  account: ReviewAccount;
  choice: {
    address: { id: number | string } | null;
    method: { id: number | string } | null;
    shippingMethods: CheckoutShippingOption[];
  };
  legalLinks: ReadonlyArray<LegalLink>;
  onAddressChange: (addressId: string) => void;
  onPay: () => void;
  onRetryAddresses: () => void;
  onShippingChange: (shippingMethodId: string) => void;
  onSignedIn: () => void;
  pay: { deposit: number | null; message: string | null; pending: boolean };
  priceChanged: boolean;
};

/** Address, shipping, consent and the deposit button, once the visitor is signed in with an address. */
function Checkout({
  addresses,
  choice,
  legalLinks,
  onAddressChange,
  onPay,
  onShippingChange,
  pay,
  priceChanged,
}: CustomOrderReviewAccountProps & { addresses: ReviewAddress[] }) {
  return (
    <div className="grid gap-8">
      <section aria-labelledby="custom-order-address">
        <h3 className="font-semibold" id="custom-order-address">نشانی تحویل</h3>
        <CheckoutAddressOptions
          addresses={addresses}
          appearance="option"
          onChange={onAddressChange}
          value={choice.address ? String(choice.address.id) : ""}
        />
      </section>
      <section aria-labelledby="custom-order-shipping">
        <h3 className="font-semibold" id="custom-order-shipping">روش ارسال</h3>
        <CheckoutShippingOptions
          appearance="option"
          methods={choice.shippingMethods}
          onChange={onShippingChange}
          value={choice.method ? String(choice.method.id) : ""}
        />
      </section>
      <div className="grid gap-4">
        <CheckoutLegalConsent legalLinks={legalLinks} />
        <p className="type-body text-muted">باقی‌مانده و هزینهٔ ارسال هنگام آماده شدن سفارش دریافت می‌شود.</p>
        {priceChanged ? (
          <StatusMessage tone="warning">قیمت به‌روز شد؛ مبلغ جدید را بررسی کنید.</StatusMessage>
        ) : null}
        <StatusRegion message={pay.message ? { text: pay.message, tone: "danger" } : null} />
        <SubmitButton
          className="min-h-control-lg"
          isPending={pay.pending}
          onPress={onPay}
          pendingLabel="در حال انتقال به درگاه…"
          size="lg"
          type="button"
        >
          {pay.deposit === null ? "پرداخت بیعانه" : `پرداخت بیعانه — ${formatNumber(pay.deposit)} تومان`}
        </SubmitButton>
      </div>
    </div>
  );
}

/**
 * The account part of the review step. Signed out, the inline sign-in takes the place of address
 * and shipping inside the same card; the wizard state and the picked files stay in memory.
 */
export function CustomOrderReviewAccount(props: CustomOrderReviewAccountProps) {
  // Why the last pay press could not go on, shown above whatever this part shows now.
  const notice = (
    <StatusRegion
      className={props.pay.message ? "mb-4" : undefined}
      message={props.pay.message ? { text: props.pay.message, tone: "warning" } : null}
    />
  );

  return match(props.account)
    .with({ status: "checking" }, { status: "loading" }, () => (
      <>
        {notice}
        <div aria-busy="true" className="grid gap-3 motion-safe:animate-pulse" role="status">
          <span className="sr-only">در حال آماده‌سازی…</span>
          <div aria-hidden="true" className="bg-surface-secondary rounded-card h-24" />
          <div aria-hidden="true" className="bg-surface-secondary rounded-card h-24" />
        </div>
      </>
    ))
    .with({ status: "signed-out" }, () => (
      <section aria-labelledby="custom-order-sign-in" className="grid gap-4">
        <h3 className="font-semibold" id="custom-order-sign-in">برای ثبت سفارش وارد شوید</h3>
        {notice}
        <InlineSignIn onSignedIn={props.onSignedIn} />
      </section>
    ))
    .with({ status: "failed" }, ({ message }) => (
      <div className="grid justify-items-start gap-3">
        {notice}
        <StatusMessage tone="danger">{message}</StatusMessage>
        <Button onPress={props.onRetryAddresses} variant="secondary">تلاش دوباره</Button>
      </div>
    ))
    .with({ status: "ready" }, ({ addresses }) => addresses.length === 0 ? (
      <div className="grid justify-items-start gap-3">
        {notice}
        <StatusMessage title="نشانی تحویل ثبت نشده است" tone="warning">
          برای ثبت سفارش، ابتدا یک نشانی به حساب خود اضافه کنید. انتخاب‌ها ذخیره می‌مانند؛ فایل‌های طرح را پس از
          بازگشت دوباره انتخاب کنید.
        </StatusMessage>
        <LinkButton href="/profile/addresses" variant="secondary">افزودن نشانی</LinkButton>
      </div>
    ) : (
      <Checkout {...props} addresses={addresses} />
    ))
    .exhaustive();
}
