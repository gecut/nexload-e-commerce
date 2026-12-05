"use client";

import { Chip } from "@heroui/react";
import { Star as StarIcon } from "@solar-icons/react-perf/category/like/Linear";
import { CheckCircle as CheckIcon } from "@solar-icons/react-perf/category/ui/Linear";
import { UserCircle as UserIcon } from "@solar-icons/react-perf/category/users/Linear";

import { BRAND_NAME } from "@/shared/config/labels";
import { formatNumber } from "@/shared/lib/format";

import type { Review } from "./_review-types";

export type ReviewCardProps = {
  review: Review;
};

export function ReviewCard({ review }: ReviewCardProps) {
  return (
    <article className="bg-surface rounded-card border-border/80 shadow-surface hover:border-border border p-4 transition-colors sm:p-5">
      {/* Header: User & Rating */}
      <div className="border-border/60 flex flex-wrap items-center justify-between gap-3 border-b pb-3">
        <div className="flex items-center gap-2.5">
          <div className="bg-surface-secondary text-accent rounded-control shadow-surface flex size-9 items-center justify-center">
            <UserIcon className="size-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <strong className="type-label text-foreground">
                {review.reviewer.displayName ?? `خریدار ${BRAND_NAME}`}
              </strong>
              {review.verifiedPurchase ? (
                <Chip color="success" size="sm" variant="soft">
                  <CheckIcon className="me-1 inline size-3" />
                  <Chip.Label>خرید تأییدشده</Chip.Label>
                </Chip>
              ) : null}
            </div>
          </div>
        </div>

        {/* Stars */}
        <div className="text-warning-soft-foreground flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <StarIcon
              key={star}
              className={`size-3.5 sm:size-4 ${
                star <= review.rating
                  ? "fill-warning text-warning-soft-foreground"
                  : "text-border fill-border"
              }`}
            />
          ))}
          <span className="text-muted type-label ms-1">
            {formatNumber(review.rating)} از ۵
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="pt-3">
        {review.title ? (
          <h4 className="type-body text-foreground mb-1.5 font-semibold">
            {review.title}
          </h4>
        ) : null}
        <p className="text-foreground type-body whitespace-pre-line">
          {review.body}
        </p>
      </div>
    </article>
  );
}
