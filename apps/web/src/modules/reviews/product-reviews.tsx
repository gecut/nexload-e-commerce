"use client";

import { useState } from "react";

import type { StatusMessageState } from "@/shared/ui/status-message";

import { reviewsPageSize } from "@/shared/config/page-sizes";
import { api, readableApiError } from "@/shared/lib/api.client";
import { StatusRegion } from "@/shared/ui/status-region";

import type { Review, ReviewPage } from "./_review-types";

import { ReviewFormDialog } from "./_review-form-dialog";
import { ReviewList } from "./_review-list";
import { reviewSubmitMessage } from "./_review-submit-message";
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
  const [totalItems, setTotalItems] = useState(initial?.totalItems ?? 0);
  const [productRating, setProductRating] = useState(initial?.rating ?? null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [rating, setRating] = useState(5);
  // The validation or failure message, shown inside the dialog.
  const [message, setMessage] = useState<StatusMessageState | null>(null);
  // The moderation or published copy after a successful submit. The dialog
  // closes on success, so this lives on the page, in a live region that
  // stays mounted, and outlives the dialog.
  const [resultMessage, setResultMessage] =
    useState<StatusMessageState | null>(null);
  const [pending, setPending] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);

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
      setTotalItems(result.totalItems);
      setProductRating(result.rating);
    } catch (error) {
      setLoadMoreMessage(readableApiError(error));
    } finally {
      setLoadingMore(false);
    }
  }

  /**
   * Re-reads the first page after a submit, so the rating and total include a review published
   * at once. A failed re-read keeps the current list: the review was still submitted.
   */
  async function refreshFirstPage(): Promise<ReviewPage | null> {
    try {
      const result = await api.reviews.list({
        page: 1,
        pageSize: reviewsPageSize,
        productId,
      });
      setReviews(result.items);
      setPage(result.page);
      setTotalPages(result.totalPages);
      setTotalItems(result.totalItems);
      setProductRating(result.rating);

      return result;
    } catch {
      // The API client already logged the failed call; the caller keeps the moderation copy.
      return null;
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
    setResultMessage(null);
    try {
      const submitted = await api.reviews.submit({
        body: body.trim(),
        productId,
        rating,
        ...(title.trim() ? { title: title.trim() } : {}),
      });
      setBody("");
      setTitle("");
      const refreshed = await refreshFirstPage();
      setResultMessage(
        reviewSubmitMessage(submitted.id, refreshed?.items ?? null),
      );
      setIsFormOpen(false);
    } catch (error) {
      setMessage({ text: readableApiError(error), tone: "danger" });
    } finally {
      setPending(false);
    }
  }

  function openForm() {
    setResultMessage(null);
    setIsFormOpen(true);
  }

  return (
    <section aria-labelledby="reviews-heading" className="flex flex-col gap-6">
      {/* A block wrapper, so the empty live region adds no flex gap. */}
      <div>
        <ReviewSummary
          onWriteReview={openForm}
          rating={productRating}
          totalItems={totalItems}
        />
        <StatusRegion
          className="has-[>*:not(:empty)]:mt-4"
          message={resultMessage}
        />
      </div>

      {/* Reviews List */}
      <ReviewList
        hasMore={page < totalPages}
        loadFailed={loadFailed}
        loadingMore={loadingMore}
        loadMoreMessage={loadMoreMessage}
        onLoadMore={() => void loadMore()}
        onWriteReview={openForm}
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
