import {
  orderReturnBounds,
  type ReturnReason,
} from "@repo/contracts/return-labels";
import { match } from "ts-pattern";

import { formatDate, formatNumber } from "@/shared/lib";

import type { ReturnOptions } from "./_api.types";

/** What the customer has filled in so far. `itemId` is empty until an item is chosen. */
export type ReturnDraft = {
  description: string;
  itemId: string;
  quantity: number;
  reason: null | ReturnReason;
};

export type ReturnDraftErrors = Partial<
  Record<"description" | "itemId" | "reason", string>
>;

export function returnableItems(
  options: ReturnOptions,
): ReturnOptions["items"] {
  return options.items.filter((item) => item.refusal === null);
}

/** The items that cannot go back, each with the reason. */
export function refusedReturnItems({ items }: ReturnOptions): Array<{ item: ReturnOptions["items"][number]; text: string }> {
  return items.flatMap((item) => (item.refusal ? [{ item, text: itemRefusalText(item.refusal) }] : []));
}

/** A new draft. A single item or reason is already chosen; with more of them, the customer chooses. */
export function emptyReturnDraft(options: ReturnOptions): ReturnDraft {
  const [item, otherItem] = returnableItems(options);
  const [reason, otherReason] = options.acceptedReasons;

  return {
    description: "",
    itemId: item && !otherItem ? String(item.id) : "",
    quantity: 1,
    reason: reason && !otherReason ? reason : null,
  };
}

export function returnDraftErrors({
  description,
  itemId,
  reason,
}: ReturnDraft): ReturnDraftErrors {
  const { maxLength, minLength } = orderReturnBounds.description;
  const length = description.trim().length;
  const errors: ReturnDraftErrors = {};

  if (!itemId) errors.itemId = "کالایی را که می‌خواهید بازگردانید انتخاب کنید.";
  if (!reason) errors.reason = "دلیل را انتخاب کنید.";
  if (length < minLength) errors.description = "بنویسید مشکل چیست.";
  if (length > maxLength)
    errors.description = `توضیح حداکثر ${formatNumber(maxLength)} نویسه است.`;

  return errors;
}

/** The errors that still stand after an edit. A field the customer has just changed is checked again at the next send. */
export function standingErrors(
  { description, itemId, reason }: ReturnDraftErrors,
  edit: Partial<ReturnDraft>,
): ReturnDraftErrors {
  return {
    ...("description" in edit ? {} : { description }),
    ...("itemId" in edit ? {} : { itemId }),
    ...("reason" in edit ? {} : { reason }),
  };
}

export function returnDeadlineText(deadline: string): string {
  return `تا پایان ${formatDate(deadline)} می‌توانید درخواست بدهید.`;
}

/** Why the customer cannot ask for a return now, or null when they can, and when the shop takes no returns at all. */
export function returnRefusalText({
  deadline,
  items,
  refusal,
}: ReturnOptions): null | string {
  return match(refusal)
    .with(null, "disabled", () => null)
    .with(
      "not-started",
      () => "بعد از تحویل سفارش می‌توانید برای بازگرداندن کالا درخواست بدهید.",
    )
    .with("window-ended", () =>
      deadline
        ? `مهلت بازگرداندن کالاهای این سفارش ${formatDate(deadline)} تمام شد.`
        : "مهلت بازگرداندن کالاهای این سفارش تمام شده است.",
    )
    .with("nothing-returnable", () =>
      items.every((item) => item.refusal === "excluded-category")
        ? "کالاهای این سفارش طبق شرایط فروشگاه بازگردانده نمی‌شوند."
        : "کالای دیگری از این سفارش قابل بازگرداندن نیست.",
    )
    .exhaustive();
}

/** Why one item of the order is missing from the choice. */
export function itemRefusalText(
  refusal: NonNullable<ReturnOptions["items"][number]["refusal"]>,
): string {
  return match(refusal)
    .with("already-requested", () => "برای همه تعداد آن درخواست داده‌اید.")
    .with("excluded-category", () => "طبق شرایط فروشگاه بازگردانده نمی‌شود.")
    .exhaustive();
}
