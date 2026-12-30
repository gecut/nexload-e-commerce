"use client";

import { LatePart, StatusRegion } from "@/shared/ui";

import { ReviewList } from "./_list.comp.client";
import { ReviewSummary } from "./_summary.comp.client";
import { type ProductReviewsOptions, useProductReviews } from "./product-reviews.feature.client";

// Closed when the page opens, so it comes after the page or with the first opening.
const loadFormDialog = () => import("./_form-dialog.comp.client").then((module) => module.ReviewFormDialog);

export function ProductReviews(options: ProductReviewsOptions) {
  const { form, hasMore, isLoadFailed, loadMore, notice, rating, reviews, totalItems } = useProductReviews(options);

  return (
    <section aria-labelledby="reviews-heading" className="flex flex-col gap-5">
      {/* A block wrapper, so the empty live region adds no flex gap. The region stays mounted: the dialog closes on
          success, and the result outlives it. */}
      <div>
        <ReviewSummary
          onWriteReview={() => void form.open()}
          rating={rating}
          totalItems={totalItems}
        />
        <StatusRegion
          className="has-[>*:not(:empty)]:mt-4"
          message={notice}
        />
      </div>

      {/* Reviews List */}
      <ReviewList
        hasMore={hasMore}
        loadFailed={isLoadFailed}
        loadingMore={loadMore.isPending}
        loadMoreMessage={loadMore.error}
        onLoadMore={() => void loadMore.run()}
        reviews={reviews}
      />

      {/* Review Submission Modal using HeroUI v3 Modal */}
      <LatePart isOpen={form.isOpen} load={loadFormDialog} onUnavailable={form.close}>
        {(ReviewFormDialog) => (
          <ReviewFormDialog
            body={form.body}
            bodyError={form.bodyError}
            condition={form.condition}
            explanation={form.explanation}
            isOpen={form.isOpen}
            message={form.notice}
            onBodyChange={form.setBody}
            onClose={form.close}
            onRatingChange={form.setRating}
            onSubmit={form.submit}
            onTitleChange={form.setTitle}
            pending={form.isPending}
            rating={form.rating}
            title={form.title}
            titleError={form.titleError}
          />
        )}
      </LatePart>
    </section>
  );
}
