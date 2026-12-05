"use client";

import { useMemo, useState } from "react";

import type { StatusMessageState } from "@/shared/ui/status-message";

import { reviewsPageSize } from "@/shared/config/page-sizes";
import { api, readableApiError } from "@/shared/lib/api.client";

import type { Review, ReviewPage } from "./_review-types";

import { ReviewFormDialog } from "./_review-form-dialog";
import { ReviewList } from "./_review-list";
import { ReviewSummary } from "./_review-summary";

export function ProductReviews({
  initial,
  productId,
}: {
  /** The first page, loaded on the server; `null` when the CMS could not answer. */
  initial: ReviewPage | null;
  productId: number | string;
}) {
  const [reviews, setReviews] = useState<Review[]>(initial?.items ?? []);
  const loadFailed = initial === null;
  const [loadMoreMessage, setLoadMoreMessage] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(initial?.page ?? 1);
  const [totalPages, setTotalPages] = useState(initial?.totalPages ?? 0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState<StatusMessageState | null>(null);
  const [pending, setPending] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const averageRating = useMemo(() => {
    if (reviews.length === 0) return 5;
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);

    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  async function loadMore() {
    if (loadingMore || page >= totalPages) return;
    setLoadingMore(true);
    setLoadMoreMessage(null);
    try {
      const result = await api.reviews.list({
        page: page + 1,
        pageSize: reviewsPageSize,
        productId,
      });
      setReviews((current) => [
        ...current,
        ...result.items.filter((item) =>
          current.every((review) => review.id !== item.id),
        ),
      ]);
      setPage(result.page);
      setTotalPages(result.totalPages);
    } catch (error) {
      setLoadMoreMessage(readableApiError(error));
    } finally {
      setLoadingMore(false);
    }
  }

  async function submit() {
    if (body.trim().length < 3) {
      setMessage({
        text: "لطفاً تجربه خرید خود را کامل‌تر بنویسید (حداقل ۳ نویسه).",
        tone: "danger",
      });

      return;
    }
    setPending(true);
    setMessage(null);
    try {
      await api.reviews.submit({
        body: body.trim(),
        productId,
        rating,
        ...(title.trim() ? { title: title.trim() } : {}),
      });
      setBody("");
      setTitle("");
      setMessage({
        text: "دیدگاه ارزشمند شما با موفقیت ثبت شد و پس از بازبینی منتشر می‌شود.",
        tone: "success",
      });
      setIsFormOpen(false);
    } catch (error) {
      setMessage({ text: readableApiError(error), tone: "danger" });
    } finally {
      setPending(false);
    }
  }

  return (
    <section aria-labelledby="reviews-heading" className="flex flex-col gap-6">
      <ReviewSummary
        averageRating={averageRating}
        count={reviews.length}
        onWriteReview={() => setIsFormOpen(true)}
      />

      {/* Reviews List */}
      <ReviewList
        hasMore={page < totalPages}
        loadFailed={loadFailed}
        loadingMore={loadingMore}
        loadMoreMessage={loadMoreMessage}
        onLoadMore={() => void loadMore()}
        onWriteReview={() => setIsFormOpen(true)}
        reviews={reviews}
      />

      {/* Review Submission Modal using HeroUI v3 Modal */}
      <ReviewFormDialog
        body={body}
        isOpen={isFormOpen}
        message={message}
        onBodyChange={setBody}
        onOpenChange={setIsFormOpen}
        onRatingChange={setRating}
        onSubmit={() => void submit()}
        onTitleChange={setTitle}
        pending={pending}
        rating={rating}
        title={title}
      />
    </section>
  );
}
