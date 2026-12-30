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

/** One request for one item of the order: its fields, its photos and the send. Every opened form starts empty. */
export function useOrderReturnForm({ options, ...context }: ReturnFormOptions) {
  const [draft, setDraft] = useState(() => emptyReturnDraft(options));
  const [errors, setErrors] = useState<ReturnDraftErrors>({});
  const photos = useReturnPhotos();
  const { isPending, isSlow, message, send: sendRequest } = useReturnSubmit(context);
  const isPreparing = photos.photos.some(({ ready }) => ready === null);
  // The options are read again after a conflict, so a chosen item can disappear from them.
  const items = returnableItems(options);
  const item = items.find(({ id }) => String(id) === draft.itemId);
  const quantity = clampQuantity(draft.quantity, 1, item?.returnableQuantity ?? 1);

  function change(next: Partial<ReturnDraft>) {
    setDraft((current) => ({ ...current, ...next }));
    setErrors((current) => standingErrors(current, next));
  }

  function check(): ReturnDraftErrors {
    const found = returnDraftErrors({ ...draft, itemId: item ? draft.itemId : "" });

    setErrors(found);

    return found;
  }

  async function send(): Promise<ReturnSendResult> {
    const found = check();

    if (!item || !draft.reason || Object.keys(found).length > 0 || isPreparing) return "open";

    return sendRequest({
      photos: photos.photos.flatMap(({ ready }) => (ready ? [ready.file] : [])),
      request: {
        description: draft.description,
        orderItemId: item.id,
        quantity,
        reason: draft.reason,
      },
    });
  }

  return {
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
    /** The chosen item. With a `returnableQuantity` over 1, the customer says how many of it go back. */
    item,
    /** What the customer chooses from. A single one is chosen already. */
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
    setItem: (itemId: string) => change({ itemId, quantity: 1 }),
    setQuantity: (next: number) => change({ quantity: next }),
    setReason: (reason: null | number | string) => change({ reason: options.acceptedReasons.find((accepted) => accepted === reason) ?? null }),
    values: { ...draft, quantity },
  };
}
