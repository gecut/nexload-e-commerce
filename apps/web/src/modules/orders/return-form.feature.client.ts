"use client";

import { returnReasonLabels } from "@repo/contracts/return-labels";
import { useState } from "react";

import type { Notice } from "@/shared/lib";

import { clampQuantity } from "@/shared/lib";

import type { ReturnOptions } from "./_api.types";
import type { ReturnFormContext, ReturnSendResult } from "./_return.types";

import {
  emptyReturnDraft,
  refusedReturnItems,
  returnableItems,
  returnDeadlineText,
  type ReturnDraft,
  returnDraftErrors,
  type ReturnDraftErrors,
  standingErrors,
} from "./_return-draft.util";
import { useReturnPhotos } from "./_return-photos.feature.client";
import { useReturnSubmit } from "./_return-submit.feature.client";

export type ReturnFormOptions = ReturnFormContext & { options: ReturnOptions };

function noticeOf(message: null | string, isSlow: boolean): Notice | null {
  if (message) return { text: message, tone: "danger" };

  return isSlow
    ? { text: "هنوز در حال ارسال است. با اینترنت کند کمی طول می‌کشد؛ این صفحه را نبندید.", tone: "info" }
    : null;
}

/** `itemId` when more than one piece of it can go back, else null. */
const countedItem = (options: ReturnOptions, itemId: string) =>
  returnableItems(options).some(({ id, returnableQuantity }) => String(id) === itemId && returnableQuantity > 1) ? itemId : null;

/** One request for one item of the order: its fields, its photos and the send. Every opened form starts empty. */
export function useOrderReturnForm({ options, ...context }: ReturnFormOptions) {
  const [draft, setDraft] = useState(() => emptyReturnDraft(options));
  /** The single item of the opened form, else empty. */
  const [givenItemId] = useState(draft.itemId);
  /** The item whose count was asked for. The question stays when its limit falls, or it would go away under the cursor. */
  const [countedItemId, setCountedItemId] = useState(() => countedItem(options, draft.itemId));
  const [errors, setErrors] = useState<ReturnDraftErrors>({});
  const photos = useReturnPhotos();
  const { isPending, isSlow, message, send: sendRequest } = useReturnSubmit(context);
  const isPreparing = photos.photos.some(({ ready }) => ready === null);
  // The options are read again after a conflict, so a chosen item or reason can disappear from them. The customer then
  // chooses again, also when one is left: their words and photos are about the old one.
  const items = returnableItems(options);
  const item = items.find(({ id }) => String(id) === draft.itemId);
  const max = item?.returnableQuantity ?? 1;
  const values: ReturnDraft = {
    description: draft.description,
    itemId: item ? draft.itemId : "",
    quantity: clampQuantity(draft.quantity, 1, max),
    reason: options.acceptedReasons.find((accepted) => accepted === draft.reason) ?? null,
  };

  function change(next: Partial<ReturnDraft>) {
    setDraft((current) => ({ ...current, ...next }));
    setErrors((current) => standingErrors(current, next));
  }

  function check(): ReturnDraftErrors {
    const found = returnDraftErrors(values);

    setErrors(found);

    return found;
  }

  async function send(): Promise<ReturnSendResult> {
    const found = check();

    if (!item || !values.reason || Object.keys(found).length > 0 || isPreparing) return "open";

    return sendRequest({
      photos: photos.photos.flatMap(({ ready }) => (ready ? [ready.file] : [])),
      request: {
        description: values.description,
        orderItemId: item.id,
        quantity: values.quantity,
        reason: values.reason,
      },
    });
  }

  return {
    /** The customer says which item goes back, also a single one that took the place of the item they had chosen. */
    asksForItem: items.length !== 1 || String(items[0]?.id) !== givenItemId,
    /** More than one piece can go back, or could when the item was chosen. `values.quantity` says how many. */
    asksForQuantity: item !== undefined && (max > 1 || countedItemId === draft.itemId),
    /** Puts the errors on the fields and gives them back, so that the look can lead the focus before it calls `send`. */
    check,
    /** What the shop asks for, and until when; to read before the first field. Null where there is nothing to say. */
    conditions: {
      deadline: options.deadline ? returnDeadlineText(options.deadline) : null,
      text: options.conditionText || null,
    },
    errors,
    isPending,
    /** A photo is not ready yet; until then nothing is sent. */
    isPreparing,
    /** The chosen item; undefined until one is chosen, and again when it cannot go back any more. */
    item,
    /** What the customer chooses from, or the single one that is chosen already: `asksForItem`. */
    items,
    notice: noticeOf(message, isSlow),
    photos,
    /** The reasons that the shop accepts. */
    reasons: options.acceptedReasons.map((reason) => ({ id: reason, label: returnReasonLabels[reason] })),
    /** The items of the order that cannot go back, each with the reason. */
    refusedItems: refusedReturnItems(options),
    /** Sends the request when the fields are right. */
    send,
    setDescription: (description: string) => change({ description }),
    setItem: (itemId: string) => {
      change({ itemId, quantity: 1 });
      setCountedItemId(countedItem(options, itemId));
    },
    setQuantity: (next: number) => change({ quantity: clampQuantity(next, 1, max) }),
    setReason: (reason: null | number | string) => change({ reason: options.acceptedReasons.find((accepted) => accepted === reason) ?? null }),
    values,
  };
}
