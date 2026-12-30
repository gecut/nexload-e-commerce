import { formatNumber } from "@/shared/lib";

/** The length of a reason, without the spaces around it. The contract has the same upper limit. */
export const cancelReasonBounds = { maxLength: 500, minLength: 3 } as const;

/** Why an order cannot be cancelled with this reason, or `null` when it can. */
export function cancelReasonError(reason: string): null | string {
  const { length } = reason.trim();

  if (length < cancelReasonBounds.minLength) return `دلیل لغو را بنویسید (حداقل ${formatNumber(cancelReasonBounds.minLength)} نویسه).`;
  if (length > cancelReasonBounds.maxLength) return `دلیل لغو حداکثر ${formatNumber(cancelReasonBounds.maxLength)} نویسه است.`;

  return null;
}
