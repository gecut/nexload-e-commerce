"use client";

import { ORPCError } from "@orpc/client";
import { customOrderConflictSchema, type CustomOrderQuote } from "@repo/contracts/custom-orders";
import { useRef, useState } from "react";
import { match } from "ts-pattern";

import { browserApi, readableApiError } from "@/shared/lib/client";

import type { PricedQuote } from "./_estimate.util";

import { clearDraft } from "./_draft-storage.util";
import { type ArtworkPick, toCreateInput, type WizardDraft } from "./_wizard-state.util";

export type SubmitRequest = {
  addressId: number | string;
  draft: WizardDraft;
  files: Record<string, ArtworkPick>;
  /** The quote the visitor saw; the CMS refuses the order when its own differs. */
  quote: PricedQuote;
  shippingMethodId: number | string;
};

export type SubmitOutcome =
  | { kind: "conflict"; quote: CustomOrderQuote }
  | { kind: "failed"; message: string }
  | { kind: "redirect"; url: string };

/** What one draft has already sent: its keys, and the order once the CMS created it. */
export type SubmitMemory = {
  customOrderId: number | string | null;
  fingerprint: string;
  orderKey: string;
  paymentKey: string;
};

export type SubmitDeps = {
  create: typeof browserApi.customOrders.create;
  createAttempt: typeof browserApi.payments.createAttempt;
  randomUUID: () => string;
};

/** The draft, its files and the expected totals: a change in any of them is a new order request. */
function fingerprintOf(request: SubmitRequest): string {
  return JSON.stringify([
    request.draft,
    request.draft.placements.map(({ code }) => {
      const file = request.files[code]?.file;

      return file ? [code, file.name, file.size, file.lastModified] : [code];
    }),
    request.addressId,
    request.shippingMethodId,
    request.quote.orderTotal,
    request.quote.depositAmount,
  ]);
}

/** Sends the order as JSON text beside one artwork file per active placement (multipart). */
async function createOrder(deps: SubmitDeps, idempotencyKey: string, request: SubmitRequest) {
  const order = toCreateInput(request.draft, {
    addressId: Number(request.addressId),
    expectedDepositAmount: request.quote.depositAmount,
    expectedOrderTotal: request.quote.orderTotal,
    idempotencyKey,
    shippingMethodId: Number(request.shippingMethodId),
  });
  const files = Object.fromEntries(request.draft.placements.flatMap(({ code }) => {
    const pick = request.files[code];

    return pick ? [[code, pick.file]] : [];
  }));
  const created = await deps.create({ files, order: JSON.stringify(order) });

  return created.id;
}

/**
 * Creates the custom order (once per draft: a retry replays the same idempotency key), then the
 * deposit payment attempt. A price conflict comes back as the CMS quote, checked against its
 * schema; any other failure as a Persian message. The browser API adapter has already logged it.
 */
export async function submitCustomOrder(
  deps: SubmitDeps,
  previous: SubmitMemory | null,
  request: SubmitRequest,
): Promise<{ memory: SubmitMemory; outcome: SubmitOutcome }> {
  const fingerprint = fingerprintOf(request);
  const memory: SubmitMemory = previous?.fingerprint === fingerprint
    ? { ...previous }
    : { customOrderId: null, fingerprint, orderKey: deps.randomUUID(), paymentKey: deps.randomUUID() };

  try {
    if (memory.customOrderId === null) memory.customOrderId = await createOrder(deps, memory.orderKey, request);

    const attempt = await deps.createAttempt({
      customOrderId: memory.customOrderId,
      idempotencyKey: memory.paymentKey,
      purpose: "deposit",
      targetType: "custom-order",
    });

    return { memory, outcome: { kind: "redirect", url: attempt.redirectUrl } };
  } catch (error) {
    if (error instanceof ORPCError && error.code === "CONFLICT") {
      const conflict = customOrderConflictSchema.safeParse(error.data);

      if (conflict.success) return { memory, outcome: { kind: "conflict", quote: conflict.data.quote } };
    }

    return { memory, outcome: { kind: "failed", message: readableApiError(error) } };
  }
}

type SubmitStatus = { message: string; status: "failed" } | { status: "idle" | "pending" };

/**
 * The pay press of the review step. It stays pending through the redirect to the gateway; the
 * stored draft is cleared only once the payment attempt exists.
 */
export function useCustomOrderSubmit({ onConflict }: { onConflict: (quote: CustomOrderQuote) => void }) {
  const memory = useRef<SubmitMemory | null>(null);
  const [submit, setSubmit] = useState<SubmitStatus>({ status: "idle" });

  async function pay(request: SubmitRequest) {
    if (submit.status === "pending") return;
    setSubmit({ status: "pending" });
    const result = await submitCustomOrder(
      {
        create: browserApi.customOrders.create,
        createAttempt: browserApi.payments.createAttempt,
        randomUUID: () => crypto.randomUUID(),
      },
      memory.current,
      request,
    );

    memory.current = result.memory;
    match(result.outcome)
      .with({ kind: "redirect" }, ({ url }) => {
        clearDraft(window.localStorage);
        window.location.assign(url);
      })
      .with({ kind: "conflict" }, ({ quote }) => {
        onConflict(quote);
        setSubmit({ status: "idle" });
      })
      .with({ kind: "failed" }, ({ message }) => setSubmit({ message, status: "failed" }))
      .exhaustive();
  }

  return {
    message: submit.status === "failed" ? submit.message : null,
    pay,
    pending: submit.status === "pending",
  };
}
