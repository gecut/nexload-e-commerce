"use client";

import type { FormEvent } from "react";

import { Alert, Button, Card, InputGroup, Separator, TextField } from "@heroui/react";
import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { TagPrice as TagPriceIcon } from "@solar-icons/react-perf/category/money/Linear";
import { ShieldCheck as ShieldIcon } from "@solar-icons/react-perf/category/security/Linear";
import { CartLarge as CartIcon } from "@solar-icons/react-perf/category/shopping/Linear";
import {
  Delivery as DeliveryIcon,
  Box as ReturnIcon,
} from "@solar-icons/react-perf/category/ui/Linear";
import { UserCircle as UserIcon } from "@solar-icons/react-perf/category/users/Linear";
import Link from "next/link";

import type { api } from "@/shared/lib/api.client";

import { formatMoney, formatNumber } from "@/shared/lib/format";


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
    <div className="sticky top-28 flex flex-col gap-4">
      <Card
        className="p-5 sm:p-6 border border-border/60 shadow-surface bg-surface"
        variant="secondary"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-border/50">
          <div className="flex items-center gap-2">
            <CartIcon className="size-5 text-accent" />
            <h2 className="type-body font-semibold text-foreground">خلاصه سفارش</h2>
          </div>
          <span className="type-label text-muted bg-overlay/60 px-2 py-0.5 rounded-control">
            {formatNumber(totalQuantity)} کالا
          </span>
        </div>

        {/* Cost Breakdown */}
        <div className="flex flex-col gap-3 py-4 type-body">
          <div className="flex items-center justify-between">
            <span className="text-muted">قیمت کالاها</span>
            <span className="font-semibold text-foreground tabular-nums">
              {formatMoney(subtotal)}
            </span>
          </div>

          {isDiscountApplied ? (
            <div className="flex items-center justify-between text-success-soft-foreground">
              <span className="flex items-center gap-1.5 font-semibold">
                <span>تخفیف اعمال‌شده</span>
                {discountCode.trim() ? (
                  <span className="type-caption bg-success/10 px-1.5 py-0.5 rounded font-mono">
                    {discountCode.trim()}
                  </span>
                ) : null}
              </span>
              <span className="font-semibold tabular-nums">
                - {formatMoney(discountAmount)}
              </span>
            </div>
          ) : null}

          <Separator className="my-1 border-border/40" />

          <div className="flex items-center justify-between pt-1">
            <span className="type-body font-semibold text-foreground">
              مبلغ قابل پرداخت
            </span>
            <div className="text-end">
              <span className="type-section-title text-foreground tabular-nums">
                {formatMoney(finalSubtotal)}
              </span>
            </div>
          </div>
        </div>

        {/* Discount Code Form */}
        <form className="mt-2 pt-4 border-t border-border/50" onSubmit={applyDiscount}>
          <p className="type-label text-foreground mb-2 flex items-center gap-1.5">
            <TagPriceIcon className="size-3.5 text-muted" />
            <span>کد تخفیف دارید؟</span>
          </p>
          <div className="flex gap-2 items-center">
            <TextField className="flex-1" name="discountCode">
              <InputGroup className="bg-background-secondary border border-border/80 rounded-control">
                <InputGroup.Prefix className="ps-3 text-muted">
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
              className="min-w-20 type-label shrink-0 cursor-pointer h-10 rounded-control"
              isDisabled={discountPending || !discountCode.trim()}
              type="submit"
              variant="secondary"
            >
              {discountPending ? "..." : "اعمال"}
            </Button>
          </div>

          {message ? (
            <Alert
              className="mt-3 type-caption"
              status={
                quote?.discountResult.status === "applied" ? "success" : "danger"
              }
            >
              <Alert.Content>
                <Alert.Description>{message}</Alert.Description>
              </Alert.Content>
            </Alert>
          ) : null}
        </form>

        {/* Main Checkout CTA */}
        <div className="mt-6">
          <Link
            className="block w-full"
            href={checkoutHref}
            onClick={async () => {
              if (flushPendingUpdates) {
                await flushPendingUpdates();
              }
            }}
          >
            <Button
              className="w-full min-h-12 type-body font-semibold shadow-raised gap-2 cursor-pointer rounded-control flex items-center justify-center"
              variant="primary"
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
            </Button>
          </Link>
          <p className="mt-2.5 type-caption text-center text-muted">
            هزینه ارسال و زمان تحویل در گام بعد محاسبه خواهد شد.
          </p>
        </div>

        {/* Trust Badges */}
        <div className="mt-6 pt-5 border-t border-border/50 grid grid-cols-1 gap-2.5">
          <div className="flex items-center gap-2.5 type-caption text-muted">
            <ShieldIcon className="size-4 text-accent shrink-0" />
            <span>پرداخت امن و تضمین اصالت سفارش</span>
          </div>
          <div className="flex items-center gap-2.5 type-caption text-muted">
            <DeliveryIcon className="size-4 text-accent shrink-0" />
            <span>ارسال سریع با بسته‌بندی ایمن</span>
          </div>
          <div className="flex items-center gap-2.5 type-caption text-muted">
            <ReturnIcon className="size-4 text-accent shrink-0" />
            <span>۷ روز ضمانت بازگشت و تعویض کالا</span>
          </div>
        </div>
      </Card>
    </div>
  );
}
