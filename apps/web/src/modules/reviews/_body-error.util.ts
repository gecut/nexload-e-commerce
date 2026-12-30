import { formatNumber } from "@/shared/lib";

import { reviewBounds } from "./_bounds.constants";

/** The body field's error, or `undefined` when the length of the body, counted after trimming, can be submitted. */
export function reviewBodyError(body: string): string | undefined {
  const { maxLength, minLength } = reviewBounds.body;
  const { length } = body.trim();

  if (length < minLength) return `لطفاً تجربه خرید خود را کامل‌تر بنویسید (حداقل ${formatNumber(minLength)} نویسه).`;
  if (length > maxLength) return `متن دیدگاه حداکثر ${formatNumber(maxLength)} نویسه است.`;

  return undefined;
}
