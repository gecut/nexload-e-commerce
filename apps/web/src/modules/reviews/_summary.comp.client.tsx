"use client";

import { Button } from "@heroui/react";
import { Star } from "@solar-icons/react-perf/category/like/Linear";
import { Pen } from "@solar-icons/react-perf/category/messages/Linear";

import { formatDecimal, formatNumber } from "@/shared/lib";

import type { ReviewRating } from "./_api.types";

type ReviewSummaryProps = {
  /** Opens the review form dialog. */
  onWriteReview: () => void;
  /** The server rating of the product; `null` without approved reviews, and then no rating is shown. */
  rating: ReviewRating;
  /** How many published reviews the product has, from the list's `totalItems`. */
  totalItems: number;
};

/** The section title with one line of rating and count, and the single write action. */
export function ReviewSummary({
  onWriteReview,
  rating,
  totalItems,
}: ReviewSummaryProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="grid gap-1">
        <h2 className="type-section-title text-foreground" id="reviews-heading">
          نظرها
        </h2>
        <p className="text-muted type-caption flex flex-wrap items-center gap-x-2 gap-y-1">
          {rating ? (
            <span className="inline-flex items-center gap-1">
              <Star
                aria-hidden="true"
                className="fill-warning text-warning-soft-foreground size-4"
              />
              <span className="text-foreground font-semibold">
                {formatDecimal(rating.average, 1)}
              </span>
              از ۵، بر اساس {formatNumber(rating.count)} دیدگاه
            </span>
          ) : null}
          {rating ? <span aria-hidden="true">·</span> : null}
          <span>
            {totalItems > 0
              ? `${formatNumber(totalItems)} نظر`
              : "هنوز نظری ثبت نشده است"}
          </span>
        </p>
      </div>
      <Button
        className="rounded-soft font-semibold active:scale-[0.97]"
        onPress={onWriteReview}
        variant="secondary"
      >
        <Pen aria-hidden="true" className="size-4" />
        نوشتن نظر
      </Button>
    </div>
  );
}
