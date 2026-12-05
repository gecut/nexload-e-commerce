"use client";

import { Button, cn } from "@heroui/react";
import { Star as StarIcon } from "@solar-icons/react-perf/category/like/Linear";
import { Pen as PenIcon } from "@solar-icons/react-perf/category/messages/Linear";
import { CheckCircle as CheckIcon } from "@solar-icons/react-perf/category/ui/Linear";

import { formatNumber } from "@/shared/lib/format";
import { SectionHeader } from "@/shared/ui/section-header";
import { formatNumber as formatDecimal } from "@nexload-sdk/persian/digits";

import type { ReviewRating } from "./_review-types";

export type ReviewSummaryProps = {
  /** Opens the review form dialog. */
  onWriteReview: () => void;
  /** The server rating of the product; `null` without approved reviews, and then no rating is shown. */
  rating: ReviewRating;
  /** How many published reviews the product has, from the list's `totalItems`. */
  totalItems: number;
};

export function ReviewSummary({
  onWriteReview,
  rating,
  totalItems,
}: ReviewSummaryProps) {
  return (
    <>
      {/* Header & Overall Summary Bar */}
      <SectionHeader
        actions={
          <Button
            className="rounded-control shadow-surface font-semibold transition active:scale-[0.98]"
            onPress={onWriteReview}
            variant="primary"
          >
            <PenIcon className="size-4" />
            ثبت دیدگاه جدید
          </Button>
        }
        description="نظرات و بازخوردهای ثبت‌شده توسط خریداران واقعی این محصول"
        eyebrow={`${formatNumber(totalItems)} نظر`}
        id="reviews-heading"
        title="دیدگاه‌ها و تجربیات خریداران"
      />

      {/* Ratings Overview Card */}
      <div className="bg-surface-secondary/40 rounded-card border-border/80 grid items-center gap-6 border p-5 sm:grid-cols-12 sm:p-6">
        {rating ? (
          <div className="border-border/60 flex flex-col items-center border-b pb-5 sm:col-span-4 sm:items-start sm:border-e sm:border-b-0 sm:pe-6 sm:pb-0">
            <div className="flex items-baseline gap-2">
              <span className="type-page-title text-foreground tracking-tight">
                {formatDecimal(rating.average, { fractionDigits: 1 })}
              </span>
              <span className="text-muted type-body font-semibold">از ۵</span>
            </div>
            <div className="text-warning-soft-foreground mt-2 flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <StarIcon
                  key={star}
                  className={`size-5 ${
                    star <= Math.round(rating.average)
                      ? "fill-warning text-warning-soft-foreground"
                      : "text-border fill-border"
                  }`}
                />
              ))}
            </div>
            <span className="text-muted type-caption mt-2">
              {`بر اساس ${formatNumber(rating.count)} دیدگاه ثبت‌شده`}
            </span>
          </div>
        ) : null}

        <div
          className={cn(
            "flex flex-col justify-center gap-2",
            rating ? "sm:col-span-8" : "sm:col-span-12",
          )}
        >
          <div className="type-label text-foreground flex items-center gap-2">
            <CheckIcon className="text-success-soft-foreground size-4 shrink-0" />
            <span>ضمانت اصالت و تطابق محصول ارسالی با تصاویر و مشخصات</span>
          </div>
          <p className="text-muted type-caption">
            تمام نظرات پس از راستی‌آزمایی خرید تأیید و بدون سانسور نمایش داده
            می‌شوند تا بتوانید خریدی مطمئن‌تر داشته باشید.
          </p>
        </div>
      </div>
    </>
  );
}
