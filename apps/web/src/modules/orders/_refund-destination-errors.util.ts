import type { z } from "zod";

import { refundHolderNameBounds } from "@repo/contracts/refund-destination";
import { match } from "ts-pattern";

import { toPersianDigits } from "@nexload-sdk/persian/digits";

export type RefundDestinationFieldErrors = { holderName?: string; value?: string };

/** The holder name's Persian copy for the contract's length bounds. */
function holderNameMessage(issue: z.core.$ZodIssue): string {
  return (
    match(issue.code)
      .with("too_small", () => `نام صاحب حساب را وارد کنید (حداقل ${toPersianDigits(refundHolderNameBounds.minLength)} نویسه).`)
      .with("too_big", () => `نام صاحب حساب حداکثر ${toPersianDigits(refundHolderNameBounds.maxLength)} نویسه است.`)
      // Open: the contract keeps its own message for any other holder name issue.
      .otherwise(() => issue.message)
  );
}

/** The first error of each field; the contract carries no UI copy, so the bound messages come from here. */
export function refundDestinationFieldErrors(issues: readonly z.core.$ZodIssue[]): RefundDestinationFieldErrors {
  const errors: RefundDestinationFieldErrors = {};

  for (const issue of issues) {
    if (issue.path[0] === "holderName") errors.holderName ??= holderNameMessage(issue);
    else errors.value ??= issue.message;
  }

  return errors;
}
