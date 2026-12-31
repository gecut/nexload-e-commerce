import type { PaymentResultOutcome, PaymentTarget } from "@repo/contracts/cms";

import { match, P } from "ts-pattern";

import type { cms } from "@/shared/lib";
import type { CallbackResultStatus } from "@nexload-sdk/payment/server";

export type DescribeAttemptOutput = Awaited<ReturnType<typeof cms.operations.payments.describeAttempt>>;

/**
 * The query of the API -> web `/payment/result` redirect: the outcome, the target it is about, and the refusal reason.
 * An order reads `target=order&orderId=…`.
 */
export function paymentResultQuery (
  outcome: PaymentResultOutcome,
  details: { reason?: string | null, target?: PaymentTarget | null } = {}
): URLSearchParams {
  const query = new URLSearchParams({ outcome, });

  if (details.target) {
    query.set(
      "target", details.target.targetType
    );
    match(details.target)
      .with(
        { targetType: "order", }, ({ orderId, }) => { query.set(
          "orderId", String(orderId)
        ); }
      )
      .exhaustive();
  }
  if (details.reason) query.set(
    "reason", details.reason
  );

  return query;
}

/**
 * Maps the SDK result status of an attempt, and what CMS says about it, to the web result query.
 * Only the shop's settlement makes a payment `succeeded`: a `paid` attempt the event handler has not booked yet is
 * `pending`, or `rejected` when the payment server already knows that it came too late.
 * `description: null` means CMS could not describe the attempt (unknown id, CMS failure): the outcome is `error`.
 */
export function mapAttemptResult (input: {
  description: DescribeAttemptOutput | null
  /** The payment server says that the money arrived for an invoice that could not take it. */
  late?: boolean
  status: CallbackResultStatus
}): URLSearchParams {
  const { description, } = input;

  if (!description) return paymentResultQuery("error");
  const target = description.target;

  return match(input.status)
    .with(
      "paid", () => match(description.settlement)
        .with(
          null, () => input.late
            ? paymentResultQuery(
              "rejected", { reason: description.rejectionReason, target, }
            )
            : paymentResultQuery(
              "pending", { target, }
            )
        )
        .with(
          "paid", () => paymentResultQuery(
            "succeeded", { target, }
          )
        )
        .with(
          "mismatch", () => paymentResultQuery(
            "rejected", { reason: "amount-mismatch", target, }
          )
        )
        .with(
          "late", () => paymentResultQuery(
            "rejected", { reason: description.rejectionReason, target, }
          )
        )
        .exhaustive()
    )
    .with(
      P.union("failed", "cancelled", "pending"), (status) => paymentResultQuery(
        status, { target, }
      )
    )
    .with(
      "error", () => paymentResultQuery("error")
    )
    .exhaustive();
}

/** The API -> web `/payment/result` redirect: a 303 the browser never caches. */
export function paymentResultRedirect (
  baseUrl: string, query: URLSearchParams
): Response {
  const location = new URL(
    "/payment/result", baseUrl
  );
  location.search = query.toString();

  return new Response(
    null, {
      headers: {
        "cache-control": "no-store",
        location: location.toString(),
      },
      status: 303,
    }
  );
}
