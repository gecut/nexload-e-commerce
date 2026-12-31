import * as z from "zod";

import type { Session } from "@/shared/lib";

import {
  apiEnv,
  clientIdentity,
  cms,
  consumeRateLimit,
  logApiError,
  logApiTrace,
  readSessionToken,
  verifySession
} from "@/shared/lib";
import { isDefinedError } from "@nexload-sdk/payload-operations/errors";

import { type DescribeAttemptOutput, mapAttemptResult, paymentResultQuery, paymentResultRedirect } from "./_result-mapping.util";
import { resultPath } from "./_route-path.util";

/** The payment server's `resultUrl`: the browser lands here after every callback. */
export const PAYMENT_RESULT_PATH = resultPath(apiEnv.paymentResultUrl);

type CustomerId = Session["userId"];

/** The query the payment server writes; anything else is untrusted input and answers `error`. */
const resultQuerySchema = z.object({
  attemptId: z.string().regex(/^\d{1,12}$/u),
  late: z.literal("1").optional(),
  status: z.enum(["paid", "failed", "cancelled", "pending", "error"]),
});

export type PaymentResultDeps = {
  /** The customer of the request's session, or null without a valid one. Defaults to the session cookie. */
  customerOf?(request: Request): CustomerId | null
  describeAttempt(input: { attemptId: string, customerId: CustomerId }): Promise<DescribeAttemptOutput>
  resultBaseUrl: string
};

/** Reads the session cookie the way the authenticated routes do; this route only reads, so a legacy cookie is not moved. */
function sessionCustomer (request: Request): CustomerId | null {
  const found = readSessionToken(request.headers.get("cookie"));

  return found ? verifySession(found.token)?.userId ?? null : null;
}

function refused (attemptId: string, reason: string, message: string): void {
  logApiTrace(
    {
      attemptId,
      component: "payments-result",
      durationMs: 0,
      event: "payment.result.refused",
      operation: "payments.result",
      outcome: "error",
      reason,
    }, message
  );
}

/**
 * Maps an attempt's result to the web `/payment/result` page with today's query. The query is checked and the
 * client rate limited before CMS is asked, so a malformed or flooding call never reaches it. Only the customer who
 * owns the attempt sees its target and outcome; without a session, or for another customer's attempt, it is `error`.
 */
export function createPaymentResultHandler (deps: PaymentResultDeps): (
  request: Request, clientAddress: string | undefined
) => Promise<Response> {
  const redirect = (query: URLSearchParams) => paymentResultRedirect(
    deps.resultBaseUrl, query
  );
  const customerOf = deps.customerOf ?? sessionCustomer;

  return async (request, clientAddress) => {
    const url = new URL(request.url);
    const parsed = resultQuerySchema.safeParse({
      attemptId: url.searchParams.get("attemptId") ?? undefined,
      late: url.searchParams.get("late") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
    });

    if (!parsed.success) {
      logApiTrace(
        {
          component: "payments-result",
          durationMs: 0,
          event: "payment.result.refused",
          operation: "payments.result",
          outcome: "error",
          reason: "query-invalid",
        }, "Payment result with a malformed query"
      );

      return redirect(paymentResultQuery("error"));
    }
    const { attemptId, late, status, } = parsed.data;

    if (status === "error") return redirect(paymentResultQuery("error"));
    const allowed = consumeRateLimit(
      `payment-result:${clientIdentity({
        headers: request.headers,
        remoteAddress: clientAddress,
        trustedHeader: apiEnv.trustedProxyHeader,
      })}`, 60, 60_000
    );

    if (!allowed) {
      refused(
        attemptId, "rate-limited", "Payment result rate limited"
      );

      return redirect(paymentResultQuery("error"));
    }
    const customerId = customerOf(request);

    if (customerId === null) {
      refused(
        attemptId, "no-session", "Payment result without a customer session"
      );

      return redirect(paymentResultQuery("error"));
    }
    const startedAt = Date.now();
    let description: DescribeAttemptOutput | null;

    try {
      description = await deps.describeAttempt({ attemptId, customerId, });
    } catch (error) {
      // Expected: an unknown attempt or another customer's; CMS answers both alike, so nothing is revealed.
      if (isDefinedError(
        error, "NOT_FOUND"
      )) {
        refused(
          attemptId, "attempt-not-found", "Payment result for an attempt the customer does not own"
        );

        return redirect(paymentResultQuery("error"));
      }
      // Handled: the payer sees the `error` page; the attempt itself is untouched and settles on its own.
      logApiError(
        {
          attemptId,
          component: "payments-result",
          durationMs: Math.max(
            0, Date.now() - startedAt
          ),
          event: "payment.result.describe_failed",
          operation: "payments.result",
          outcome: "failure",
        }, error, "Payment attempt could not be described"
      );
      description = null;
    }

    return redirect(mapAttemptResult({ description, late: late === "1", status, }));
  };
}

export const handlePaymentResult = createPaymentResultHandler({
  describeAttempt: (input) => cms.operations.payments.describeAttempt(input),
  resultBaseUrl: apiEnv.publicWebUrl,
});
