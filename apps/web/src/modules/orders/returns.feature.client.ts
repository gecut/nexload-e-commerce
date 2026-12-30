"use client";

import { useState } from "react";

import type { Notice } from "@/shared/lib";

import { browserApi, clientEnv, readableApiError } from "@/shared/lib/client";

import type { OrderDetail, OrderReturn, ReturnOptions } from "./_api.types";
import type { ReturnFormContext, UnansweredReturn } from "./_return.types";

import { returnDeadlineText, returnRefusalText } from "./_return-draft.util";
import { openReturn, type ReturnOpening } from "./_return-opening.service";

export type OrderReturnsOptions = {
  /** What the customer can ask for, read with the page; null when it does not matter yet or could not be read. */
  initialOptions: null | ReturnOptions;
  order: Pick<OrderDetail, "availableActions" | "id" | "returns">;
  /** Reads the order again, with its requests and its actions. */
  refreshOrder: () => Promise<void>;
};

/** Whether goods of an order can go back, and what the form of the next request needs. */
export function useOrderReturns({ initialOptions, order, refreshOrder }: OrderReturnsOptions) {
  const [options, setOptions] = useState(initialOptions);
  const [isOpening, setOpening] = useState(false);
  const [error, setError] = useState<null | string>(null);
  const [unanswered, setUnanswered] = useState<null | UnansweredReturn>(null);
  const canRequest = order.availableActions.includes("request-return");
  const notice: Notice | null = error ? { text: error, tone: "danger" } : null;

  async function readOptions() {
    try {
      const next = await browserApi.returns.options({ orderId: order.id });

      setOptions(next);

      return next;
    } catch (cause) {
      setOptions(null);
      setError(readableApiError(cause));

      return null;
    }
  }

  async function open(): Promise<ReturnOpening["kind"]> {
    setError(null);
    setOpening(true);
    const opening = await openReturn(options, readOptions);

    if (opening.kind === "refused") {
      setError(opening.message);
      await refreshOrder();
    }
    setOpening(false);

    return opening.kind;
  }

  async function refresh() {
    const [next] = await Promise.all([readOptions(), refreshOrder()]);

    return next;
  }

  const formContext: ReturnFormContext = {
    knownReturnIds: order.returns.map(({ id }) => id),
    onOutdated: async (reason) => {
      const next = await refresh();

      if (next?.refusal === null) return true;
      setError(reason);

      return false;
    },
    onSent: async () => {
      await refresh();
      setError(null);
    },
    onUnanswered: setUnanswered,
    orderId: order.id,
    unanswered,
  };

  return {
    can: { request: canRequest },
    /** What to say after a request was sent. */
    confirmation: { text: "پاسخ فروشگاه را همین‌جا و در اعلان‌ها می‌بینید.", title: "درخواست شما ثبت شد" },
    /** What to know before a request: until when it can be made, or its rule while nobody promises a time. */
    explanation: options?.refusal === null && options.deadline
      ? returnDeadlineText(options.deadline)
      : "برای هر کالا یک درخواست جدا بفرستید.",
    /** What `useOrderReturnForm` needs from the order. */
    formContext,
    /** An `open` is on its way. */
    isOpening,
    notice,
    /**
     * Asks whether the form may open. `form`: it may. `refused`: `notice` says why, and the order was read again, so
     * the button may be gone. `unread`: the shop did not answer, and the next press tries again.
     */
    open,
    /** The choices of the form; null while they are not known. */
    options,
    /** The address of a photo of a request. The browser sends the session cookie with an image. */
    photoUrl: (photoId: OrderReturn["photoIds"][number]) => `${clientEnv.apiUrl}/returns/photos/${photoId}`,
    /** Why no request can be made now, known without a press. */
    refusal: !canRequest && options ? returnRefusalText(options) : null,
  };
}
