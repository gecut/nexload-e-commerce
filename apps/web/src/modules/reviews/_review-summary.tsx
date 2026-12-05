"use client";

import { Button } from "@heroui/react";
import { Star as StarIcon } from "@solar-icons/react-perf/category/like/Linear";
import { Pen as PenIcon } from "@solar-icons/react-perf/category/messages/Linear";
import { CheckCircle as CheckIcon } from "@solar-icons/react-perf/category/ui/Linear";

import { formatNumber } from "@/shared/lib/format";
import { SectionHeader } from "@/shared/ui/section-header";

export type ReviewSummaryProps = {
  /** The mean rating of the loaded reviews, as a numeric string or number. */
  averageRating: number | string;
  /** How many reviews are loaded. */
  count: number;
  /** Opens the review form dialog. */
  onWriteReview: () => void;
};

export function ReviewSummary({
  averageRating,
  count,
  onWriteReview,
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
        eyebrow={`${formatNumber(count)} نظر`}
        id="reviews-heading"
        title="دیدگاه‌ها و تجربیات خریداران"
      />

      {/* Ratings Overview Card */}
      <div className="bg-surface-secondary/40 rounded-card border-border/80 grid items-center gap-6 border p-5 sm:grid-cols-12 sm:p-6">
        <div className="border-border/60 flex flex-col items-center border-b pb-5 sm:col-span-4 sm:items-start sm:border-e sm:border-b-0 sm:pe-6 sm:pb-0">
          <div className="flex items-baseline gap-2">
            <span className="type-page-title text-foreground tracking-tight">
              {formatNumber(Number(averageRating))}
            </span>
            <span className="text-muted type-body font-semibold">از ۵</span>
          </div>
          <div className="text-warning-soft-foreground mt-2 flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <StarIcon
                key={star}
                className={`size-5 ${
                  star <= Math.round(Number(averageRating))
                    ? "fill-warning text-warning-soft-foreground"
                    : "text-border fill-border"
                }`}
              />
            ))}
          </div>
          <span className="text-muted type-caption mt-2">
            بر اساس {formatNumber(count)} دیدگاه ثبت‌شده
          </span>
        </div>

        <div className="flex flex-col justify-center gap-2 sm:col-span-8">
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
