"use client";

import { Button } from "@heroui/react";

import type { LegalLink } from "@/modules/content/features";
import type { Notice } from "@/shared/lib";

import { discountButtonText } from "@/modules/carts";
import {
  FormField,
  FormInput,
  Money,
  SectionHeader,
  ShippingAmount,
  StatusMessage,
  SubmitButton,
  TaxLine,
  useReturnedFocus,
} from "@/shared/ui";

import type { CheckoutPreview } from "./_state.types";
import type { CheckoutPanelFeature } from "./panel.feature.client";

import { CheckoutLegalConsent } from "./_legal-consent.comp";
import { CheckoutMessage } from "./_message.comp.client";

type CheckoutPaymentSummaryProps = {
  /** False while a payment is on its way and once the order is placed: its code stays. */
  canChoose: boolean;
  canPay: boolean;
  discount: CheckoutPanelFeature["discount"];
  isPending: boolean;
  isPreviewPending: boolean;
  legalLinks: ReadonlyArray<LegalLink>;
  message: null | Notice;
  onPay: () => Promise<void>;
  preview: CheckoutPreview;
  shippingPaymentMode: CheckoutPreview["availableShippingMethods"][number]["paymentMode"] | null;
  unpaidOrderId: null | number | string;
};

export function CheckoutPaymentSummary({
  canChoose,
  canPay,
  discount,
  isPending,
  isPreviewPending,
  legalLinks,
  message,
  onPay,
  preview,
  shippingPaymentMode,
  unpaidOrderId,
}: CheckoutPaymentSummaryProps) {
  // The button of the code rests while the amounts are read, and is gone from the keyboard when no code is left.
  const discountForm = useReturnedFocus<HTMLFormElement>(isPreviewPending);

  return (
    <aside className="form-card rounded-surface bg-surface-secondary text-surface-foreground p-5 md:p-7 lg:sticky lg:top-header-sticky">
      <SectionHeader title="خلاصه پرداخت" />
      <dl
        aria-busy={isPreviewPending}
        className={`type-body mt-6 grid gap-3 transition-opacity ${isPreviewPending ? "opacity-45" : ""}`}
      >
        <div className="flex justify-between">
          <dt className="text-muted">جمع کالاها</dt>
          <dd className="font-semibold">
            <Money amount={preview.subtotal} />
          </dd>
        </div>
        {preview.discountAmount > 0 ? (
          <div className="text-success-soft-foreground flex justify-between">
            <dt>تخفیف</dt>
            <dd className="font-semibold">
              − <Money amount={preview.discountAmount} />
            </dd>
          </div>
        ) : null}
        <div className="flex justify-between">
          <dt className="text-muted">هزینه ارسال</dt>
          <dd className="font-semibold">
            <ShippingAmount
              amount={preview.shippingAmount}
              paymentMode={shippingPaymentMode}
            />
          </dd>
        </div>
        <TaxLine
          taxAmount={preview.taxAmount}
          taxIncludedInPrices={preview.taxIncludedInPrices}
        />
        <div className="type-body mt-2 flex justify-between pt-4">
          <dt className="font-semibold">مبلغ قابل پرداخت</dt>
          <dd className="font-semibold">
            <Money amount={preview.finalAmount} />
          </dd>
        </div>
      </dl>
      <form
        className="mt-6 grid gap-2"
        ref={discountForm}
        onSubmit={(event) => {
          event.preventDefault();
          void discount.submit();
        }}
      >
        <FormField
          error={discount.error}
          isDisabled={!canChoose}
          label="کد تخفیف"
          onChange={discount.setInput}
          value={discount.input}
        >
          <div className="flex gap-2">
            <FormInput className="min-w-0 flex-1" />
            <Button
              className="shrink-0 font-semibold"
              isDisabled={!discount.canSubmit}
              type="submit"
              variant="secondary"
            >
              {discountButtonText[discount.action]}
            </Button>
          </div>
        </FormField>
      </form>
      {discount.notice ? (
        <StatusMessage className="mt-4" tone="success">
          {discount.notice}
        </StatusMessage>
      ) : null}
      <CheckoutMessage message={message} unpaidOrderId={unpaidOrderId} />
      <CheckoutLegalConsent legalLinks={legalLinks} />
      <SubmitButton
        className="mt-6"
        isDisabled={!canPay}
        isPending={isPending}
        onPress={() => void onPay()}
        pendingLabel="در حال انتقال به درگاه…"
        type="button"
      >
        پرداخت <Money amount={preview.finalAmount} />
      </SubmitButton>
      <p className="type-caption text-muted mt-3 text-center">
        موجودی، قیمت و شرایط تخفیف هنگام ثبت سفارش دوباره بررسی می‌شود.
      </p>
    </aside>
  );
}
