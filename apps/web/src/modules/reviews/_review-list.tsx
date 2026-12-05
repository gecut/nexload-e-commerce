"use client";

import { Button } from "@heroui/react";
import {
  ChatRoundDots as CommentIcon,
  Pen as PenIcon,
} from "@solar-icons/react-perf/category/messages/Linear";

import { EmptyState } from "@/shared/ui/empty-state";
import { StatusMessage } from "@/shared/ui/status-message";

import type { Review } from "./_review-types";

import { ReviewCard } from "./_review-card";

export type ReviewListProps = {
  hasMore: boolean;
  loadFailed: boolean;
  loadingMore: boolean;
  loadMoreMessage: string | null;
  onLoadMore: () => void;
  onWriteReview: () => void;
  reviews: Review[];
};

export function ReviewList({
  hasMore,
  loadFailed,
  loadingMore,
  loadMoreMessage,
  onLoadMore,
  onWriteReview,
  reviews,
}: ReviewListProps) {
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
                className="rounded-control type-body min-h-11 px-5 font-semibold"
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
      ) : (
        /* Empty State */
        <EmptyState
          action={
            <Button
              className="rounded-control shadow-surface font-semibold"
              onPress={onWriteReview}
              variant="primary"
            >
              <PenIcon className="size-4" />
              ثبت اولین دیدگاه
            </Button>
          }
          description="اگر این کلاه را خریده‌اید، با ثبت تجربیات خود به سایر خریداران در انتخاب بهتر کمک کنید."
          icon={<CommentIcon className="size-8" />}
          title="اولین نفری باشید که نظر می‌دهد!"
          titleAs="h3"
        />
      )}
    </div>
  );
}
