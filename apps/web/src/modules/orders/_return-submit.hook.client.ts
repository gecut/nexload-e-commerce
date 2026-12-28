"use client";

import type { ReturnReason } from "@repo/contracts/return-labels";

import { ORPCError } from "@orpc/client";
import { useEffect, useRef, useState } from "react";
import { match } from "ts-pattern";

import { browserApi, readableApiError } from "@/shared/lib/client";

import type { OrderDetail, OrderReturn } from "./_api.types";

export type ReturnRequest = {
  description: string;
  orderItemId: OrderReturn["item"]["id"];
  quantity: number;
  reason: ReturnReason;
};

type ReturnIds = ReadonlyArray<OrderReturn["id"]>;

/** A request that was sent and got no answer, with the requests the order listed before it. */
export type UnansweredReturn = {
  knownReturnIds: ReturnIds;
  request: ReturnRequest;
};

export type ReturnSubmission = {
  /** The requests the page lists now. */
  knownReturnIds: ReturnIds;
  orderId: OrderDetail["id"];
  photos: File[];
  request: ReturnRequest;
  /** What an earlier press sent without getting an answer: it may already stand in the order, whatever changed since. */
  unanswered: null | UnansweredReturn;
};

export type ReturnSubmitDeps = {
  create: (input: {
    orderId: OrderDetail["id"];
    photos: File[];
    request: string;
  }) => Promise<unknown>;
  listReturns: (orderId: OrderDetail["id"]) => Promise<OrderReturn[]>;
};

export type ReturnOutcome =
  /** `isOutdated`: the order or the settings changed, so the choices on the page are no longer right. */
  | { isOutdated: boolean; kind: "refused"; message: string }
  | { kind: "sent" }
  /** `unanswered`: the request to look for before anything is sent again. */
  | { kind: "unknown"; unanswered: UnansweredReturn };

/** The text is not compared: the shop may store it in another form, and a miss here would send the request twice. */
async function hasArrived(
  deps: ReturnSubmitDeps,
  orderId: OrderDetail["id"],
  { knownReturnIds, request }: UnansweredReturn,
): Promise<boolean> {
  const returns = await deps.listReturns(orderId);

  return returns.some(
    (sent) =>
      !knownReturnIds.some((id) => String(id) === String(sent.id)) &&
      String(sent.item.id) === String(request.orderItemId) &&
      sent.quantity === request.quantity &&
      sent.reason === request.reason,
  );
}

/**
 * Sends one request. The API has no key that recognises a repeat, so a lost answer is never followed by another send:
 * the order itself is read first, and only a request that it does not list goes out again, on the customer's next press.
 */
export async function submitReturn(
  deps: ReturnSubmitDeps,
  submission: ReturnSubmission,
): Promise<ReturnOutcome> {
  const { knownReturnIds, orderId, photos, request, unanswered } = submission;
  const attempt: UnansweredReturn = { knownReturnIds, request };

  if (unanswered) {
    try {
      const isSameItem =
        String(unanswered.request.orderItemId) === String(request.orderItemId);

      // An earlier request for another item says nothing about this one, so this one still goes out.
      if ((await hasArrived(deps, orderId, unanswered)) && isSameItem)
        return { kind: "sent" };
    } catch {
      // The order cannot be read (the browser API adapter logged it), so a second send could be a second request.
      return { kind: "unknown", unanswered };
    }
  }
  try {
    await deps.create({ orderId, photos, request: JSON.stringify(request) });

    return { kind: "sent" };
  } catch (error) {
    if (error instanceof ORPCError && error.status < 500) {
      return {
        isOutdated: error.code === "CONFLICT",
        kind: "refused",
        message: readableApiError(error),
      };
    }
  }
  try {
    return (await hasArrived(deps, orderId, attempt))
      ? { kind: "sent" }
      : { kind: "unknown", unanswered: attempt };
  } catch {
    // Still no connection: the next press looks again.
    return { kind: "unknown", unanswered: attempt };
  }
}

const UNKNOWN_RESULT =
  "پاسخی از فروشگاه نرسید و معلوم نیست درخواست ثبت شد یا نه. اینترنت را بررسی کنید و دوباره دکمه ارسال را بزنید؛ اگر ثبت شده باشد، دوباره ثبت نمی‌شود.";

/** Longer than this, the customer reads that the photos are still on their way. */
const SLOW_SEND_MS = 6_000;

type SendState =
  | { message: string; status: "failed" }
  | { isSlow: boolean; status: "sending" }
  | { status: "idle" };

export type ReturnSubmitOptions = {
  knownReturnIds: ReturnSubmission["knownReturnIds"];
  /** Reads the choices again; the refusal says why. */
  onOutdated: (refusal: string) => Promise<void>;
  /** Runs before the form is ready again, so the page never offers the request that was just sent. */
  onSent: () => Promise<void>;
  /** Kept by the owner of the form: closing the form must not forget a request that may have arrived. */
  onUnanswered: (unanswered: null | UnansweredReturn) => void;
  orderId: OrderDetail["id"];
  unanswered: null | UnansweredReturn;
};

/** The send press of the return form: one request at a time, whatever the connection does. */
export function useReturnSubmit({
  knownReturnIds,
  onOutdated,
  onSent,
  onUnanswered,
  orderId,
  unanswered,
}: ReturnSubmitOptions) {
  const [state, setState] = useState<SendState>({ status: "idle" });
  const isSending = useRef(false);
  const isWaiting = state.status === "sending";

  useEffect(() => {
    if (!isWaiting) return;
    const timer = setTimeout(
      () => setState({ isSlow: true, status: "sending" }),
      SLOW_SEND_MS,
    );

    return () => clearTimeout(timer);
  }, [isWaiting]);

  async function send({
    photos,
    request,
  }: Pick<ReturnSubmission, "photos" | "request">) {
    if (isSending.current) return;
    isSending.current = true;
    setState({ isSlow: false, status: "sending" });
    const outcome = await submitReturn(
      {
        create: browserApi.returns.create,
        listReturns: async (id) =>
          (await browserApi.orders.detail({ orderId: id })).returns,
      },
      {
        knownReturnIds,
        orderId,
        photos,
        request,
        unanswered,
      },
    );

    onUnanswered(outcome.kind === "unknown" ? outcome.unanswered : null);
    await match(outcome)
      .with({ kind: "sent" }, onSent)
      .with({ kind: "refused" }, async ({ isOutdated, message }) => {
        if (isOutdated) await onOutdated(message);
        setState({ message, status: "failed" });
      })
      .with({ kind: "unknown" }, async () =>
        setState({ message: UNKNOWN_RESULT, status: "failed" }),
      )
      .exhaustive();
    isSending.current = false;
  }

  return {
    isPending: isWaiting,
    isSlow: state.status === "sending" && state.isSlow,
    message: state.status === "failed" ? state.message : null,
    send,
  };
}
