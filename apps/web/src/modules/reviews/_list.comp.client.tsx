"use client";

import { Button } from "@heroui/react";

import { StatusMessage } from "@/shared/ui";

import type { ReviewItem } from "./_api.types";

import { ReviewCard } from "./_card.comp.client";

type ReviewListProps = {
  hasMore: boolean;
  loadFailed: boolean;
  loadingMore: boolean;
  loadMoreMessage: string | null;
  onLoadMore: () => void;
  reviews: ReviewItem[];
};

export function ReviewList({
  hasMore,
  loadFailed,
  loadingMore,
  loadMoreMessage,
  onLoadMore,
  reviews,
}: ReviewListProps) {
  // No reviews: the summary line says so and holds the one write action.
  if (!loadFailed && reviews.length === 0) return null;

  return (
    <div className="grid gap-3.5">
      {loadFailed ? (
        <StatusMessage tone="danger">
          دیدگاه‌ها دریافت نشد. لطفاً اتصال اینترنت خود را بررسی و صفحه را دوباره
          بارگذاری کنید.
        </StatusMessage>
      ) : reviews.length > 0 ? (
        <div className="grid gap-3">
          {reviews.map((review) => (
            <ReviewCard key={String(review.id)} review={review} />
          ))}

          {hasMore ? (
            <div className="flex justify-center pt-2">
              <Button
                className="rounded-soft type-body min-h-11 px-5 font-semibold"
                isPending={loadingMore}
                onPress={onLoadMore}
                variant="secondary"
              >
                {loadingMore ? "در حال بارگذاری…" : "نمایش دیدگاه‌های بیشتر"}
              </Button>
            </div>
          ) : null}

          {loadMoreMessage ? (
            <StatusMessage tone="danger">{loadMoreMessage}</StatusMessage>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
