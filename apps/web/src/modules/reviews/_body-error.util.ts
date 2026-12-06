import { toPersianDigits } from "@nexload-sdk/persian/digits";

/** The shortest review body the form accepts, counted after trimming. */
const MIN_BODY_LENGTH = 3;

/** The body field's error, or `undefined` when the body is long enough to submit. */
export function reviewBodyError(body: string): string | undefined {
  return body.trim().length < MIN_BODY_LENGTH
    ? `لطفاً تجربه خرید خود را کامل‌تر بنویسید (حداقل ${toPersianDigits(MIN_BODY_LENGTH)} نویسه).`
    : undefined;
}
