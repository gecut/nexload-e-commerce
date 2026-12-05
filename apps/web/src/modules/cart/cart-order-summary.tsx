"use client";

import type { FormEvent } from "react";

import { Button, Card, InputGroup, Separator, TextField } from "@heroui/react";
import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { TagPrice as TagPriceIcon } from "@solar-icons/react-perf/category/money/Linear";
import { ShieldCheck as ShieldIcon } from "@solar-icons/react-perf/category/security/Linear";
import { CartLarge as CartIcon } from "@solar-icons/react-perf/category/shopping/Linear";
import {
  Delivery as DeliveryIcon,
  Box as ReturnIcon,
} from "@solar-icons/react-perf/category/ui/Linear";
import { UserCircle as UserIcon } from "@solar-icons/react-perf/category/users/Linear";

import type { api } from "@/shared/lib/api.client";

import { formatNumber } from "@/shared/lib/format";
import { CodeText } from "@/shared/ui/code-text";
import { LinkButton } from "@/shared/ui/link-button";
import { Money } from "@/shared/ui/money";
import { StatusMessage } from "@/shared/ui/status-message";

type Quote = Awaited<ReturnType<typeof api.cart.quote>>;

export type CartOrderSummaryProps = {
  applyDiscount: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  checkoutHref: string;
  discountCode: string;
  discountPending: boolean;
  finalSubtotal: number;
  flushPendingUpdates?: () => Promise<void>;
  message: string | null;
  quote: Quote | null;
  setDiscountCode: (value: string) => void;
  subtotal: number;
  totalQuantity: number;
};

export function CartOrderSummary({
  applyDiscount,
  checkoutHref,
  discountCode,
  discountPending,
  finalSubtotal,
  flushPendingUpdates,
  message,
  quote,
  setDiscountCode,
  subtotal,
  totalQuantity,
}: CartOrderSummaryProps) {
  const discountAmount = Math.max(0, subtotal - finalSubtotal);
  const isDiscountApplied =
    quote?.discountResult.status === "applied" && discountAmount > 0;

  return (
    <div className="flex flex-col gap-4">
      <Card
        className="border-border/60 shadow-surface bg-surface border p-5 sm:p-6"
        variant="secondary"
      >
        {/* Header */}
        <div className="border-border/50 flex items-center justify-between border-b pb-4">
          <div className="flex items-center gap-2">
            <CartIcon className="text-accent size-5" />
            <h2 className="type-body text-foreground font-semibold">
              خلاصه سفارش
            </h2>
          </div>
          <span className="type-label text-muted bg-overlay/60 rounded-control px-2 py-0.5">
            {formatNumber(totalQuantity)} کالا
          </span>
        </div>

        {/* Cost Breakdown */}
        <div className="type-body flex flex-col gap-3 py-4">
          <div className="flex items-center justify-between">
            <span className="text-muted">قیمت کالاها</span>
            <span className="text-foreground font-semibold tabular-nums">
              <Money amount={subtotal} />
            </span>
          </div>

          {isDiscountApplied ? (
            <div className="text-success-soft-foreground flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-semibold">
                <span>تخفیف اعمال‌شده</span>
                {discountCode.trim() ? (
                  <span className="type-caption">
                    <CodeText>{discountCode.trim()}</CodeText>
                  </span>
                ) : null}
              </span>
              <span className="font-semibold tabular-nums">
                - <Money amount={discountAmount} />
              </span>
            </div>
          ) : null}

          <Separator className="border-border/40 my-1" />

          <div className="flex items-center justify-between pt-1">
            <span className="type-body text-foreground font-semibold">
              مبلغ قابل پرداخت
            </span>
            <div className="text-end">
              <span className="type-section-title text-foreground tabular-nums">
                <Money amount={finalSubtotal} />
              </span>
            </div>
          </div>
        </div>

        {/* Discount Code Form */}
        <form
          className="border-border/50 mt-2 border-t pt-4"
          onSubmit={applyDiscount}
        >
          <p className="type-label text-foreground mb-2 flex items-center gap-1.5">
            <TagPriceIcon className="text-muted size-3.5" />
            <span>کد تخفیف دارید؟</span>
          </p>
          <div className="flex items-center gap-2">
            <TextField aria-label="کد تخفیف" className="flex-1" name="discountCode">
              <InputGroup className="bg-background-secondary border-border/80 rounded-control border">
                <InputGroup.Prefix className="text-muted ps-3">
                  <TagPriceIcon className="size-4" />
                </InputGroup.Prefix>
                <InputGroup.Input
                  className="type-caption py-2 pe-3"
                  dir="ltr"
                  onChange={(e) => setDiscountCode(e.target.value)}
                  placeholder="مثلاً: OFF20"
                  value={discountCode}
                />
              </InputGroup>
            </TextField>
            <Button
              className="type-label rounded-control h-10 min-w-20 shrink-0 cursor-pointer"
              isDisabled={discountPending || !discountCode.trim()}
              type="submit"
              variant="secondary"
            >
              {discountPending ? "..." : "اعمال"}
            </Button>
          </div>

          {message ? (
            <StatusMessage
              className="type-caption mt-3"
              tone={
                quote?.discountResult.status === "applied"
                  ? "success"
                  : "danger"
              }
            >
              {message}
            </StatusMessage>
          ) : null}
        </form>

        {/* Main Checkout CTA */}
        <div className="mt-6">
          <LinkButton
            className="shadow-raised w-full"
            href={checkoutHref}
            onClick={async () => {
              if (flushPendingUpdates) {
                await flushPendingUpdates();
              }
            }}
            size="lg"
          >
            {checkoutHref.startsWith("/auth") ? (
              <UserIcon className="size-4 shrink-0" />
            ) : null}
            <span>
              {checkoutHref.startsWith("/auth")
                ? "ورود و ثبت سفارش"
                : "تکمیل و انتخاب آدرس ارسال"}
            </span>
            <ArrowLeftIcon className="size-4 shrink-0" />
          </LinkButton>
          <p className="type-caption text-muted mt-2.5 text-center">
            هزینه ارسال و زمان تحویل در گام بعد محاسبه خواهد شد.
          </p>
        </div>

        {/* Trust Badges */}
        <div className="border-border/50 mt-6 grid grid-cols-1 gap-2.5 border-t pt-5">
          <div className="type-caption text-muted flex items-center gap-2.5">
            <ShieldIcon className="text-accent size-4 shrink-0" />
            <span>پرداخت امن و تضمین اصالت سفارش</span>
          </div>
          <div className="type-caption text-muted flex items-center gap-2.5">
            <DeliveryIcon className="text-accent size-4 shrink-0" />
            <span>ارسال سریع با بسته‌بندی ایمن</span>
          </div>
          <div className="type-caption text-muted flex items-center gap-2.5">
            <ReturnIcon className="text-accent size-4 shrink-0" />
            <span>۷ روز ضمانت بازگشت و تعویض کالا</span>
          </div>
        </div>
      </Card>
    </div>
  );
}
