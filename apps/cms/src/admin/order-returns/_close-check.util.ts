import type { PanelOperationsClient } from "@/shared/lib/panel-operations.adapter";

import { checkSettlement } from "@/shared/lib/settlement-check.util";
import { parseTypedToman } from "@/shared/lib/typed-toman.util";

type CloseInput = Omit<Parameters<PanelOperationsClient["returns"]["close"]>[0], "returnId">;

/** What stands in the boxes. */
export type CloseFields = { amount: string; date: string; outcome: string; reference: string };

/** The sentence at each box that is wrong. */
export type CloseErrors = Partial<CloseFields>;

function amountError(amount: number | null, refundableAmount: number): string | null {
  if (amount === null || amount < 0) return "مبلغ را به تومان وارد کنید؛ صفر قبول نیست.";

  return amount > refundableAmount ? "این مبلغ از پول قابل بازگشت بیشتر است." : null;
}

/**
 * What the end of a request sends, or what is wrong with each box. Without `isMoneyBack` the three boxes of the money are
 * closed and count for nothing. The day of a transfer is possible from `earliest` on.
 */
export function checkClose(
  { isMoneyBack, ...fields }: CloseFields & { isMoneyBack: boolean },
  { earliest, now, refundableAmount }: { earliest: string; now: Date; refundableAmount: number },
): { errors: CloseErrors; ok: false } | { input: CloseInput; ok: true } {
  const outcome = fields.outcome.trim();
  const errors: CloseErrors = outcome === "" ? { outcome: "نتیجه را بنویسید." } : {};

  if (!isMoneyBack) return errors.outcome ? { errors, ok: false } : { input: { outcome }, ok: true };
  const amount = parseTypedToman(fields.amount);
  const wrongAmount = amountError(amount, refundableAmount);
  const transfer = checkSettlement(fields, { earliest, now });

  if (wrongAmount !== null) errors.amount = wrongAmount;
  if (!transfer.ok && transfer.dateError !== null) errors.date = transfer.dateError;
  if (!transfer.ok && transfer.referenceError !== null) errors.reference = transfer.referenceError;
  if (amount === null || !transfer.ok || Object.keys(errors).length > 0) return { errors, ok: false };

  return {
    input: { outcome, refund: { amount, reference: transfer.transferReference, transferredAt: transfer.transferredAt } },
    ok: true,
  };
}
