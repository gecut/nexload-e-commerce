import { z } from "zod";

import {
  apiEnv,
  clientIdentity,
  cms,
  consumeRateLimit,
  logApiError,
  logApiTrace
} from "@/shared/lib";

import { type DescribeAttemptOutput, mapAttemptResult, paymentResultQuery, paymentResultRedirect } from "./_result-mapping.util";

/** The payment server's `resultUrl`: the browser lands here after every callback. */
export const PAYMENT_RESULT_PATH = "/rpc/payments/result";

/** The query the payment server writes; anything else is untrusted input and answers `error`. */
const resultQuerySchema = z.object({
  attemptId: z.string().regex(/^\d{1,12}$/u),
  status: z.enum(["paid", "failed", "cancelled", "pending", "error"]),
});

export type PaymentResultDeps = {
  describeAttempt(attemptId: string): Promise<DescribeAttemptOutput>
  resultBaseUrl: string
};

/**
 * Maps an attempt's result to the web `/payment/result` page with today's query. The query is checked and the
 * client rate limited before CMS is asked, so a malformed or flooding call never reaches it.
 */
export function createPaymentResultHandler (deps: PaymentResultDeps): (
  request: Request, clientAddress: string | undefined
) => Promise<Response> {
  const redirect = (query: URLSearchParams) => paymentResultRedirect(
    deps.resultBaseUrl, query
  );

  return async (request, clientAddress) => {
    const url = new URL(request.url);
    const parsed = resultQuerySchema.safeParse({
      attemptId: url.searchParams.get("attemptId") ?? undefined,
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
    const { attemptId, status, } = parsed.data;

    if (status === "error") return redirect(paymentResultQuery("error"));
    const allowed = consumeRateLimit(
      `payment-result:${clientIdentity({
        headers: request.headers,
        remoteAddress: clientAddress,
        trustedHeader: apiEnv.trustedProxyHeader,
      })}`, 60, 60_000
    );

    if (!allowed) {
      logApiTrace(
        {
          attemptId,
          component: "payments-result",
          durationMs: 0,
          event: "payment.result.refused",
          operation: "payments.result",
          outcome: "error",
          reason: "rate-limited",
        }, "Payment result rate limited"
      );

      return redirect(paymentResultQuery("error"));
    }
    const startedAt = Date.now();
    let description: DescribeAttemptOutput | null;

    try {
      description = await deps.describeAttempt(attemptId);
    } catch (error) {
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

    return redirect(mapAttemptResult({ description, status, }));
  };
}

export const handlePaymentResult = createPaymentResultHandler({
  describeAttempt: (attemptId) => cms.operations.payments.describeAttempt({ attemptId, }),
  resultBaseUrl: apiEnv.publicWebUrl,
});
