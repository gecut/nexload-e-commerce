/**
 * What a review may hold; a text is counted without the spaces around it. The contract has the same upper limits, but it
 * would bring a schema library into the page.
 */
export const reviewBounds = {
  body: { maxLength: 4_000, minLength: 3 },
  title: { maxLength: 120 },
} as const;

/** The ratings that a review can give, from the worst to the best. */
export const reviewRatings = [1, 2, 3, 4, 5] as const;

export type GivenRating = (typeof reviewRatings)[number];
