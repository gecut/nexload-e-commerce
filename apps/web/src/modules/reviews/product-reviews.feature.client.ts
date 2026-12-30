"use client";

import { useState } from "react";

import type { Notice } from "@/shared/lib";

import { reviewsPageSize } from "@/shared/lib";
import { browserApi, fetchCurrentUser, isSignedOutError, readableApiError, useAccountGate } from "@/shared/lib/client";

import type { ReviewItem, ReviewPage } from "./_api.types";

import { reviewBodyError } from "./_body-error.util";
import { type GivenRating } from "./_bounds.constants";
import { reviewSubmitMessage } from "./_submit-message.util";
import { reviewTitleError } from "./_title-error.util";

export type ProductReviewsOptions = {
  /** The first page, loaded on the server; `null` when the CMS could not answer. */
  initial: ReviewPage | null;
  productId: number | string;
};

const startRating: GivenRating = 5;

/** The published reviews of a product, and the form for a new one. */
export function useProductReviews({ initial, productId }: ProductReviewsOptions) {
  const [reviews, setReviews] = useState<ReviewItem[]>(initial?.items ?? []);
  const [loadMoreError, setLoadMoreError] = useState<null | string>(null);
  const [isLoadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(initial?.page ?? 1);
  const [totalPages, setTotalPages] = useState(initial?.totalPages ?? 0);
  const [totalItems, setTotalItems] = useState(initial?.totalItems ?? 0);
  const [productRating, setProductRating] = useState(initial?.rating ?? null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [bodyError, setBodyError] = useState<string>();
  const [titleError, setTitleError] = useState<string>();
  const [rating, setRating] = useState<GivenRating>(startRating);
  const [formNotice, setFormNotice] = useState<Notice | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [isPending, setPending] = useState(false);
  const [isFormOpen, setFormOpen] = useState(false);
  const openAccountGate = useAccountGate();
  const hasMore = page < totalPages;

  function showCounts(result: ReviewPage) {
    setPage(result.page);
    setTotalPages(result.totalPages);
    setTotalItems(result.totalItems);
    setProductRating(result.rating);
  }

  async function loadMore() {
    if (isLoadingMore || !hasMore) return;
    setLoadingMore(true);
    setLoadMoreError(null);
    try {
      const result = await browserApi.reviews.list({ page: page + 1, pageSize: reviewsPageSize, productId });

      setReviews((current) => [
        ...current,
        ...result.items.filter((item) => current.every((review) => review.id !== item.id)),
      ]);
      showCounts(result);
    } catch (error) {
      setLoadMoreError(readableApiError(error));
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
      const result = await browserApi.reviews.list({ page: 1, pageSize: reviewsPageSize, productId });

      setReviews(result.items);
      showCounts(result);

      return result;
    } catch {
      // The API client already logged the failed call; the caller keeps the moderation copy.
      return null;
    }
  }

  async function submit() {
    if (isPending) return;
    const wrongBody = reviewBodyError(body);
    const wrongTitle = reviewTitleError(title);

    setBodyError(wrongBody);
    setTitleError(wrongTitle);
    if (wrongBody || wrongTitle) return;
    setPending(true);
    setFormNotice(null);
    setNotice(null);
    try {
      const submitted = await browserApi.reviews.submit({
        body: body.trim(),
        productId,
        rating,
        ...(title.trim() ? { title: title.trim() } : {}),
      });

      setBody("");
      setTitle("");
      setRating(startRating);
      const refreshed = await refreshFirstPage();

      setNotice(reviewSubmitMessage(submitted.id, refreshed?.items ?? null));
      setFormOpen(false);
    } catch (cause) {
      setFormNotice({ text: readableApiError(cause), tone: "danger" });
    } finally {
      setPending(false);
    }
  }

  function showForm() {
    setNotice(null);
    setFormNotice(null);
    setFormOpen(true);
  }

  // A guest meets the account gate first; signing in there opens the form and submits nothing. When the question itself
  // fails, the visitor may well be a member: the form opens, and the shop checks the session when the review comes.
  async function openForm() {
    try {
      await fetchCurrentUser();
    } catch (error) {
      if (isSignedOutError(error)) {
        openAccountGate({ onSignedIn: showForm, reason: "review" });

        return;
      }
    }
    showForm();
  }

  return {
    form: {
      body,
      bodyError,
      /** Keeps what was written. An error belongs to one attempt, so a reopened form does not show a stale one. */
      close: () => {
        setBodyError(undefined);
        setTitleError(undefined);
        setFormOpen(false);
      },
      /** Who may write a review. */
      condition: "تنها خریداران کالا مجاز به ثبت نظر معتبر هستند.",
      /** What becomes of a review, to read before it is sent. */
      explanation: "نظر و امتیاز شما پس از بررسی، برای راهنمایی سایر خریداران منتشر خواهد شد.",
      /** Here and not in the look, because a sign-in opens the form and a sent review closes it. */
      isOpen: isFormOpen,
      isPending,
      /** Why the shop refused the review. */
      notice: formNotice,
      open: openForm,
      rating,
      setBody: (next: string) => {
        setBodyError(undefined);
        setBody(next);
      },
      setRating,
      setTitle: (next: string) => {
        setTitleError(undefined);
        setTitle(next);
      },
      submit,
      title,
      titleError,
    },
    hasMore,
    /** The server could not read the reviews. */
    isLoadFailed: initial === null,
    loadMore: { error: loadMoreError, isPending: isLoadingMore, run: loadMore },
    /** What became of a sent review. The form is closed by then, so it belongs to the page. */
    notice,
    /** Null without published reviews. */
    rating: productRating,
    reviews,
    totalItems,
  };
}
