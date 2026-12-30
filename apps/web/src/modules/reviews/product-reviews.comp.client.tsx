"use client";

import { useState } from "react";

import type { StatusMessageState } from "@/shared/ui";

import { reviewsPageSize } from "@/shared/lib";
import { browserApi, fetchCurrentUser, readableApiError, useAccountGate } from "@/shared/lib/client";
import { LatePart, StatusRegion } from "@/shared/ui";

import type { ReviewItem, ReviewPage } from "./_api.types";

import { ReviewList } from "./_list.comp.client";
import { reviewSubmitMessage } from "./_submit-message.util";
import { ReviewSummary } from "./_summary.comp.client";

// Closed when the page opens, so it comes after the page or with the first opening.
const loadFormDialog = () => import("./_form-dialog.comp.client").then((module) => module.ReviewFormDialog);

export function ProductReviews({
  initial,
  productId,
}: {
  /** The first page, loaded on the server; `null` when the CMS could not answer. */
  initial: ReviewPage | null;
  productId: number | string;
}) {
  const [reviews, setReviews] = useState<ReviewItem[]>(initial?.items ?? []);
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
  // The submit failure message, shown inside the dialog.
  const [message, setMessage] = useState<StatusMessageState | null>(null);
  // The moderation or published copy after a successful submit. The dialog
  // closes on success, so this lives on the page, in a live region that
  // stays mounted, and outlives the dialog.
  const [resultMessage, setResultMessage] = useState<StatusMessageState | null>(
    null,
  );
  const [pending, setPending] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const openAccountGate = useAccountGate();

  async function loadMore() {
    if (loadingMore || page >= totalPages) return;
    setLoadingMore(true);
    setLoadMoreMessage(null);
    try {
      const result = await browserApi.reviews.list({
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
      const result = await browserApi.reviews.list({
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
    setPending(true);
    setMessage(null);
    setResultMessage(null);
    try {
      const submitted = await browserApi.reviews.submit({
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

  // A guest meets the account gate first; signing in there opens the form and submits nothing.
  async function writeReview() {
    try {
      await fetchCurrentUser();
    } catch {
      openAccountGate({ onSignedIn: openForm, reason: "review" });

      return;
    }
    openForm();
  }

  return (
    <section aria-labelledby="reviews-heading" className="flex flex-col gap-5">
      {/* A block wrapper, so the empty live region adds no flex gap. */}
      <div>
        <ReviewSummary
          onWriteReview={() => void writeReview()}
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
        reviews={reviews}
      />

      {/* Review Submission Modal using HeroUI v3 Modal */}
      <LatePart isOpen={isFormOpen} load={loadFormDialog} onUnavailable={() => setIsFormOpen(false)}>
        {(ReviewFormDialog) => (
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
        )}
      </LatePart>
    </section>
  );
}
