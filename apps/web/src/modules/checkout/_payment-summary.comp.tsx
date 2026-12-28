import { Button } from "@heroui/react";

import type { LegalLink } from "@/modules/content/client";
import type { StatusMessageState } from "@/shared/ui";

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
import { CheckoutMessage } from "./_message.comp.client";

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
  unpaidOrderId,
}: {
  appliedDiscountCode: string | undefined;
  discountError: string | undefined;
  discountInput: string;
  discountNotice: string | null;
  legalLinks: ReadonlyArray<LegalLink>;
  message: null | StatusMessageState;
  onApplyDiscount: (event: React.FormEvent<HTMLFormElement>) => Promise<void>;
  onDiscountInputChange: (value: string) => void;
  onPay: () => Promise<void>;
  pending: boolean;
  preview: CheckoutPreview;
  previewPending: boolean;
  selectedShippingMethod:
    CheckoutPreview["availableShippingMethods"][number] | undefined;
  unpaidOrderId: null | number | string;
}) {
  return (
    <aside className="form-card rounded-surface bg-surface-secondary text-surface-foreground p-5 md:p-7 lg:sticky lg:top-header-sticky">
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
        <div className="type-body mt-2 flex justify-between pt-4">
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
          isDisabled={unpaidOrderId !== null}
          label="کد تخفیف"
          onChange={onDiscountInputChange}
          value={discountInput}
        >
          <div className="flex gap-2">
            <FormInput className="min-w-0 flex-1" />
            <Button
              className="shrink-0 font-semibold"
              isDisabled={previewPending || unpaidOrderId !== null}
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
      <CheckoutMessage message={message} unpaidOrderId={unpaidOrderId} />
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
