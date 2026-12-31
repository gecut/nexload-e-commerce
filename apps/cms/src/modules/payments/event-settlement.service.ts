import type { PaymentSettlementKind } from "@repo/schema/payments/settlement";
import type { PayloadRequest } from "payload";

import { match } from "ts-pattern";
import * as z from "zod";

import type { Money } from "@nexload-sdk/persian";

import { applyOrderTransition, logOrderTransitioned, type TransitionRequest } from "@/modules/orders";
import { type InvoiceTarget, writeCmsError } from "@/shared/lib";
import { runAfterCommit, withTransaction } from "@nexload-sdk/payload-hooks";
import { type PaymentEvent, type PaymentEventHandlers } from "@nexload-sdk/payment/payload";

import { bookIncident, writePaymentOutbox } from "./_incident.service";
import {
  addCapture,
  capturedToman,
  lockTarget,
  moneySchema,
  rebookSettlement,
  recordSettlement,
  settlementContext,
} from "./_settlement.service";

type OrderTarget = Extract<InvoiceTarget, { targetType: "order" }>;

/** The lifecycle moves the handlers call; replaceable so a test can make one fail after the settlement row. */
export type PaymentEventDependencies = {
  applyOrderTransition: typeof applyOrderTransition;
};

type PaymentEventHandler = (event: PaymentEvent, req: PayloadRequest) => Promise<void>;

/** The SDK events the shop settles; the plugin's `events` option takes them (`PaymentEventHandlers`). */
export type ShopPaymentEventHandlers = Record<"onAttemptFailed" | "onInvoicePaid" | "onInvoicePaidLate", PaymentEventHandler>;

const defaultDependencies: PaymentEventDependencies = { applyOrderTransition, };

const attemptIdSchema = z.string().regex(/^\d{1,12}$/u);

/** The SDK's `onInvoicePaid` / `onInvoicePaidLate` payload. */
const paidPayloadSchema = z.object({ amount: moneySchema, attemptId: attemptIdSchema, methodType: z.string().min(1), });

/** The SDK's `onAttemptFailed` payload. `verifiedAmount` comes with an amount mismatch, `null` when the provider named none. */
const failedPayloadSchema = z.object({
  attemptId: attemptIdSchema,
  failureCode: z.string().min(1),
  verifiedAmount: moneySchema.nullish(),
});

/** The SDK failure code of a capture whose verified amount differs from the attempt's payable amount. */
const AMOUNT_MISMATCH = "AMOUNT_MISMATCH";

/**
 * Reads an SDK event payload. A payload of the wrong shape is logged once and dropped: throwing would leave the event
 * undispatched, and the SDK redispatch job never gives an event up, so a payload that can never parse would be retried
 * for ever. Only the issue count is logged, never the payload.
 */
function parsePayload<Schema extends z.ZodType>(schema: Schema, event: PaymentEvent): z.infer<Schema> | null {
  const parsed = schema.safeParse(event.payload);

  if (parsed.success) return parsed.data;
  writeCmsError(
    { durationMs: 0, event: "payment.event.payload_invalid", eventName: event.name, invoiceId: event.invoiceId, issueCount: parsed.error.issues.length, },
    // A code only: the ZodError message lists the issues, which echo the SDK payload into the log.
    new Error("PAYMENT_EVENT_PAYLOAD_INVALID"),
    "Payment event payload has an unexpected shape; event dropped",
  );

  return null;
}

/** What applying an on-time capture did; `logTransition` writes the target's milestone log after commit. */
type Application = { applied: true; logTransition: () => void } | { applied: false };

async function applyOrderPayment(
  req: PayloadRequest,
  dependencies: PaymentEventDependencies,
  target: OrderTarget,
  provider: string,
): Promise<Application> {
  const request: TransitionRequest = {
    actor: { kind: "system", },
    actorId: null,
    actorName: provider,
    orderId: target.orderId,
    to: "paid",
  };
  const transition = await dependencies.applyOrderTransition(req, request);

  if ("refused" in transition) return { applied: false, };

  return { applied: true, logTransition: () => logOrderTransitioned(request, transition.from), };
}

/**
 * The shop's payment event handlers. Each runs in one transaction on the event's request and books the attempt in
 * `payment-settlements` first: a replayed event finds it booked and changes nothing. SDK events are delivered after
 * commit, at least once; a handler that throws rolls back and is retried by the SDK redispatch job.
 */
export function createPaymentEventHandlers(
  dependencies: PaymentEventDependencies = defaultDependencies,
): ShopPaymentEventHandlers {
  /** `onInvoicePaid`: the target moves (order `paid`), or takes the late path when it refuses. */
  async function onInvoicePaid(event: PaymentEvent, req: PayloadRequest): Promise<void> {
    const paid = parsePayload(paidPayloadSchema, event);

    if (!paid) return;
    const { amount, attemptId, methodType, } = paid;

    await withTransaction(req, async () => {
      const context = await settlementContext(req, event.invoiceId);
      const captured = capturedToman(amount);
      const kind: PaymentSettlementKind = captured.exact ? "paid" : "mismatch";
      // The target lock comes first: the settlement row's foreign keys hold the payment row (target -> payment -> refund).
      await lockTarget(req, context.target);
      const booked = await recordSettlement(req, { amount: captured.amount, attemptId, invoiceId: event.invoiceId, kind, paymentId: context.paymentId, });

      if (booked === "duplicate") return;
      if (!captured.exact) return bookIncident(req, context, { amount: captured.amount, attemptId, kind: "mismatch", });
      const application = await match(context.target)
        .with({ targetType: "order", }, (target) => applyOrderPayment(req, dependencies, target, methodType))
        .exhaustive();

      if (!application.applied) {
        // Expired, cancelled or already paid before this handler ran: the same path as `onInvoicePaidLate`.
        await rebookSettlement(req, attemptId, "late");

        return bookIncident(req, context, { amount: captured.amount, attemptId, kind: "late", });
      }
      await addCapture(req, context.paymentId, captured.amount, () => "paid");
      await writePaymentOutbox(req, context.paymentId, {
        payload: { orderId: context.target.orderId, paymentId: context.paymentId, succeeded: true, },
        type: "payment.verified",
      });
      runAfterCommit(req, `payment-settled:${attemptId}`, application.logTransition);
    });
  }

  /** `onInvoicePaidLate`: the invoice could not take the payment (ended, cancelled, paid by another attempt). */
  async function onInvoicePaidLate(event: PaymentEvent, req: PayloadRequest): Promise<void> {
    const paid = parsePayload(paidPayloadSchema, event);

    if (!paid) return;
    const { amount, attemptId, } = paid;

    await withTransaction(req, async () => {
      const context = await settlementContext(req, event.invoiceId);
      const captured = capturedToman(amount);
      const kind = captured.exact ? "late" as const : "mismatch" as const;
      // The target lock comes first: the settlement row's foreign keys hold the payment row (target -> payment -> refund).
      await lockTarget(req, context.target);
      const booked = await recordSettlement(req, { amount: captured.amount, attemptId, invoiceId: event.invoiceId, kind, paymentId: context.paymentId, });

      if (booked === "duplicate") return;
      await bookIncident(req, context, { amount: captured.amount, attemptId, kind, });
    });
  }

  /** A wrong-amount capture: the customer's money arrived but the SDK refused it. Booked as an incident. */
  async function settleMismatch(event: PaymentEvent, req: PayloadRequest, attemptId: string, verified: Money | null): Promise<void> {
    // A success reported with no amount is a mismatch too; nothing is known to be captured, so nothing is booked.
    const amount = verified === null ? 0 : capturedToman(verified).amount;

    await withTransaction(req, async () => {
      const context = await settlementContext(req, event.invoiceId);
      // The target lock comes first: the settlement row's foreign keys hold the payment row (target -> payment -> refund).
      await lockTarget(req, context.target);
      const booked = await recordSettlement(req, { amount, attemptId, invoiceId: event.invoiceId, kind: "mismatch", paymentId: context.paymentId, });

      if (booked === "duplicate") return;
      await bookIncident(req, context, { amount, attemptId, kind: "mismatch", });
    });
  }

  /** Any other failure moves no money; an order is told its payment did not go through. */
  async function recordFailure(event: PaymentEvent, req: PayloadRequest): Promise<void> {
    await withTransaction(req, async () => {
      const context = await settlementContext(req, event.invoiceId);

      await writePaymentOutbox(req, context.paymentId, {
        payload: { orderId: context.target.orderId, paymentId: context.paymentId, succeeded: false, },
        type: "payment.verified",
      });
    });
  }

  async function onAttemptFailed(event: PaymentEvent, req: PayloadRequest): Promise<void> {
    const failed = parsePayload(failedPayloadSchema, event);

    if (!failed) return;
    const { attemptId, failureCode, verifiedAmount, } = failed;

    await match(failureCode)
      .with(AMOUNT_MISMATCH, () => settleMismatch(event, req, attemptId, verifiedAmount ?? null))
      // Failure codes are open: adapters and the API report their own codes; only a mismatch captured money.
      .otherwise(() => recordFailure(event, req));
  }

  return { onAttemptFailed, onInvoicePaid, onInvoicePaidLate, };
}

export const paymentEventHandlers = createPaymentEventHandlers() satisfies Partial<PaymentEventHandlers>;
