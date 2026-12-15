import type { PaymentSettlementKind } from "@repo/schema/payments/settlement";
import type { PayloadRequest } from "payload";

import { commitTransaction, initTransaction, killTransaction } from "payload";
import { match } from "ts-pattern";
import { z } from "zod";

import {
  applyCustomOrderTransition,
  type CustomOrderTransitionRequest,
  logCustomOrderTransitioned,
} from "@/modules/custom-orders";
import { applyOrderTransition, logOrderTransitioned, type TransitionRequest } from "@/modules/orders";
import { type InvoiceTarget } from "@/shared/lib";
import { runAfterCommit } from "@nexload-sdk/payload-hooks";
import { type PaymentEvent, type PaymentEventHandlers } from "@nexload-sdk/payment/payload";

import { bookIncident, mismatchedAmount, writePaymentOutbox } from "./_incident.service";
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
type CustomOrderTarget = Extract<InvoiceTarget, { targetType: "custom-order" }>;

/** The lifecycle moves the handlers call; replaceable so a test can make one fail after the settlement row. */
export type PaymentEventDependencies = {
  applyCustomOrderTransition: typeof applyCustomOrderTransition;
  applyOrderTransition: typeof applyOrderTransition;
};

type PaymentEventHandler = (event: PaymentEvent, req: PayloadRequest) => Promise<void>;

/** The SDK events the shop settles; the plugin's `events` option takes them (`PaymentEventHandlers`). */
export type ShopPaymentEventHandlers = Record<"onAttemptFailed" | "onInvoicePaid" | "onInvoicePaidLate", PaymentEventHandler>;

const defaultDependencies: PaymentEventDependencies = { applyCustomOrderTransition, applyOrderTransition, };

const attemptIdSchema = z.string().regex(/^\d{1,12}$/u);

/** The SDK's `onInvoicePaid` / `onInvoicePaidLate` payload (`sdk:payment/src/payload/settle/settle.ts:150`). */
const paidPayloadSchema = z.object({ amount: moneySchema, attemptId: attemptIdSchema, methodType: z.string().min(1), });

/** The SDK's `onAttemptFailed` payload (`sdk:payment/src/payload/operations/record-verification.ts:77`). */
const failedPayloadSchema = z.object({ attemptId: attemptIdSchema, failureCode: z.string().min(1), });

/** The SDK failure code of a capture whose verified amount differs from the attempt's payable amount. */
const AMOUNT_MISMATCH = "AMOUNT_MISMATCH";

/** Runs `work` in one transaction on the event's request: every write of a handler commits or rolls back together. */
async function inTransaction(req: PayloadRequest, work: () => Promise<void>): Promise<void> {
  const started = await initTransaction(req);

  try {
    await work();
    if (started) await commitTransaction(req);
  } catch (error) {
    // Rethrown, not logged: the SDK dispatcher logs the failed event once and its redispatch job retries it.
    if (started) await killTransaction(req);
    throw error;
  }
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

/** A captured deposit moves the custom order to `deposit-paid`, a captured balance to `ready-to-ship`. */
async function applyCustomOrderPayment(
  req: PayloadRequest,
  dependencies: PaymentEventDependencies,
  target: CustomOrderTarget,
  provider: string,
): Promise<Application> {
  const request: CustomOrderTransitionRequest = {
    actor: { kind: "system", },
    actorId: null,
    actorName: provider,
    customOrderId: target.customOrderId,
    to: match(target.purpose)
      .with("deposit", () => "deposit-paid" as const)
      .with("balance", () => "ready-to-ship" as const)
      .exhaustive(),
  };
  const transition = await dependencies.applyCustomOrderTransition(req, request);

  if ("refused" in transition) return { applied: false, };

  return { applied: true, logTransition: () => logCustomOrderTransitioned(request, transition), };
}

/**
 * The shop's payment event handlers. Each runs in one transaction on the event's request and books the attempt in
 * `payment-settlements` first: a replayed event finds it booked and changes nothing. SDK events are delivered after
 * commit, at least once; a handler that throws rolls back and is retried by the SDK redispatch job.
 */
export function createPaymentEventHandlers(
  dependencies: PaymentEventDependencies = defaultDependencies,
): ShopPaymentEventHandlers {
  /** `onInvoicePaid`: the target moves (order `paid`, custom order on), or takes the late path when it refuses. */
  async function onInvoicePaid(event: PaymentEvent, req: PayloadRequest): Promise<void> {
    const { amount, attemptId, methodType, } = paidPayloadSchema.parse(event.payload);

    await inTransaction(req, async () => {
      const context = await settlementContext(req, event.invoiceId);
      const captured = capturedToman(amount);
      const kind: PaymentSettlementKind = captured.exact ? "paid" : "mismatch";
      const booked = await recordSettlement(req, { amount: captured.amount, attemptId, invoiceId: event.invoiceId, kind, paymentId: context.paymentId, });

      if (booked === "duplicate") return;
      await lockTarget(req, context.target);
      if (!captured.exact) return bookIncident(req, context, { amount: captured.amount, attemptId, kind: "mismatch", });
      const application = await match(context.target)
        .with({ targetType: "order", }, (target) => applyOrderPayment(req, dependencies, target, methodType))
        .with({ targetType: "custom-order", }, (target) => applyCustomOrderPayment(req, dependencies, target, methodType))
        .exhaustive();

      if (!application.applied) {
        // Expired, cancelled or already paid before this handler ran: the same path as `onInvoicePaidLate`.
        await rebookSettlement(req, attemptId, "late");

        return bookIncident(req, context, { amount: captured.amount, attemptId, kind: "late", });
      }
      await addCapture(req, context.paymentId, captured.amount, () => "paid");
      if (context.target.targetType === "order") {
        await writePaymentOutbox(req, context.paymentId, {
          payload: { orderId: context.target.orderId, paymentId: context.paymentId, succeeded: true, },
          type: "payment.verified",
        });
      }
      runAfterCommit(req, `payment-settled:${attemptId}`, application.logTransition);
    });
  }

  /** `onInvoicePaidLate`: the invoice could not take the payment (ended, cancelled, paid by another attempt). */
  async function onInvoicePaidLate(event: PaymentEvent, req: PayloadRequest): Promise<void> {
    const { amount, attemptId, } = paidPayloadSchema.parse(event.payload);

    await inTransaction(req, async () => {
      const context = await settlementContext(req, event.invoiceId);
      const captured = capturedToman(amount);
      const kind = captured.exact ? "late" as const : "mismatch" as const;
      const booked = await recordSettlement(req, { amount: captured.amount, attemptId, invoiceId: event.invoiceId, kind, paymentId: context.paymentId, });

      if (booked === "duplicate") return;
      await lockTarget(req, context.target);
      await bookIncident(req, context, { amount: captured.amount, attemptId, kind, });
    });
  }

  /** A wrong-amount capture: the customer's money arrived but the SDK refused it. Booked as an incident. */
  async function settleMismatch(event: PaymentEvent, req: PayloadRequest, attemptId: string): Promise<void> {
    await inTransaction(req, async () => {
      const context = await settlementContext(req, event.invoiceId);
      // A success reported with no amount is a mismatch too; nothing is known to be captured, so nothing is booked.
      const amount = (await mismatchedAmount(req, attemptId))?.amount ?? 0;
      const booked = await recordSettlement(req, { amount, attemptId, invoiceId: event.invoiceId, kind: "mismatch", paymentId: context.paymentId, });

      if (booked === "duplicate") return;
      await lockTarget(req, context.target);
      await bookIncident(req, context, { amount, attemptId, kind: "mismatch", });
    });
  }

  /** Any other failure moves no money; an order is told its payment did not go through. */
  async function recordFailure(event: PaymentEvent, req: PayloadRequest): Promise<void> {
    await inTransaction(req, async () => {
      const context = await settlementContext(req, event.invoiceId);

      if (context.target.targetType !== "order") return;
      await writePaymentOutbox(req, context.paymentId, {
        payload: { orderId: context.target.orderId, paymentId: context.paymentId, succeeded: false, },
        type: "payment.verified",
      });
    });
  }

  async function onAttemptFailed(event: PaymentEvent, req: PayloadRequest): Promise<void> {
    const { attemptId, failureCode, } = failedPayloadSchema.parse(event.payload);

    await match(failureCode)
      .with(AMOUNT_MISMATCH, () => settleMismatch(event, req, attemptId))
      // Failure codes are open: adapters and the API report their own codes; only a mismatch captured money.
      .otherwise(() => recordFailure(event, req));
  }

  return { onAttemptFailed, onInvoicePaid, onInvoicePaidLate, };
}

export const paymentEventHandlers = createPaymentEventHandlers() satisfies Partial<PaymentEventHandlers>;
