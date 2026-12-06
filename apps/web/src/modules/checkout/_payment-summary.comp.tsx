import { Button } from "@heroui/react";

import type { LegalLink } from "@/modules/content/client";

import {
  FormField,
  FormInput,
  Money,
  SectionHeader,
  ShippingAmount,
  StatusMessage,
  SubmitButton,
  TaxLine,
} from "@/shared/ui";

import type { CheckoutPreview } from "./_state.service";

import { CheckoutLegalConsent } from "./_legal-consent.comp";

export function CheckoutPaymentSummary({
  appliedDiscountCode,
  discountError,
  discountInput,
  discountNotice,
  legalLinks,
  message,
  onApplyDiscount,
  onDiscountInputChange,
  onPay,
  pending,
  preview,
  previewPending,
  selectedShippingMethod,
}: {
  appliedDiscountCode: string | undefined;
  discountError: string | undefined;
  discountInput: string;
  discountNotice: string | null;
  legalLinks: ReadonlyArray<LegalLink>;
  message: string | null;
  onApplyDiscount: (event: React.FormEvent<HTMLFormElement>) => Promise<void>;
  onDiscountInputChange: (value: string) => void;
  onPay: () => Promise<void>;
  pending: boolean;
  preview: CheckoutPreview;
  previewPending: boolean;
  selectedShippingMethod:
    | CheckoutPreview["availableShippingMethods"][number]
    | undefined;
}) {
  return (
    <aside className="rounded-surface bg-surface text-surface-foreground shadow-raised p-5 md:p-7 lg:sticky lg:top-28">
      <SectionHeader title="خلاصه پرداخت" />
      <dl
        aria-busy={previewPending}
        className={`type-body mt-6 grid gap-3 transition-opacity ${previewPending ? "opacity-45" : ""}`}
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
              paymentMode={selectedShippingMethod?.paymentMode ?? null}
            />
          </dd>
        </div>
        <TaxLine
          taxAmount={preview.taxAmount}
          taxIncludedInPrices={preview.taxIncludedInPrices}
        />
        <div className="border-border type-body mt-2 flex justify-between border-t pt-4">
          <dt className="font-semibold">مبلغ قابل پرداخت</dt>
          <dd className="font-semibold">
            <Money amount={preview.finalAmount} />
          </dd>
        </div>
      </dl>
      <form
        className="mt-6 grid gap-2"
        onSubmit={(event) => void onApplyDiscount(event)}
      >
        <FormField
          error={discountError}
          label="کد تخفیف"
          onChange={onDiscountInputChange}
          value={discountInput}
        >
          <div className="flex gap-2">
            <FormInput className="min-w-0 flex-1" />
            <Button
              className="shrink-0 font-semibold"
              isDisabled={previewPending}
              type="submit"
              variant="secondary"
            >
              {appliedDiscountCode
                ? discountInput.trim() === appliedDiscountCode
                  ? "حذف"
                  : "تغییر"
                : "اعمال"}
            </Button>
          </div>
        </FormField>
      </form>
      {discountNotice ? (
        <StatusMessage className="mt-4" tone="success">
          {discountNotice}
        </StatusMessage>
      ) : null}
      {message ? (
        <StatusMessage className="mt-4" tone="danger">
          {message}
        </StatusMessage>
      ) : null}
      <CheckoutLegalConsent legalLinks={legalLinks} />
      <SubmitButton
        className="mt-6 w-full"
        isDisabled={previewPending || !selectedShippingMethod}
        isPending={pending}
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
