import {
  apiEnv,
  clientIdentity,
  consumeRateLimit,
  logApiError,
  logApiTrace
} from "@/shared/lib";

import { paymentResultQuery, paymentResultRedirect } from "./_result-mapping.util";
import { callbackPathPattern } from "./_route-path.util";
import { paymentServer } from "./server.service";

/** The provider return route: `<PAYMENT_CALLBACK_URL>/<attemptId>`, as the payment server builds it. */
export const SDK_CALLBACK_PATH = callbackPathPattern(apiEnv.paymentCallbackUrl);

const ATTEMPT_ID = /^\d{1,12}$/u;

export type SdkCallbackDeps = {
  handleCallback(attemptId: string, request: Request): Promise<Response>
  resultBaseUrl: string
};

/**
 * The gateway return route, GET or POST and unauthenticated: the attempt id and the rate limit are checked before
 * the payment server, so a malformed or flooding call never reaches CMS. The payment server answers the 303.
 */
export function createSdkCallbackHandler (deps: SdkCallbackDeps): (
  request: Request, attemptId: string, clientAddress: string | undefined
) => Promise<Response> {
  const refuse = () => paymentResultRedirect(
    deps.resultBaseUrl, paymentResultQuery("error")
  );

  return async (request, attemptId, clientAddress) => {
    const startedAt = Date.now();

    if (!ATTEMPT_ID.test(attemptId)) {
      logApiTrace(
        {
          component: "payments-callback",
          durationMs: 0,
          event: "payment.callback.refused",
          operation: "payments.callback",
          outcome: "error",
          reason: "attempt-id-invalid",
        }, "Payment callback with a malformed attempt id"
      );

      return refuse();
    }
    const allowed = consumeRateLimit(
      `payment-callback:${clientIdentity({
        headers: request.headers,
        remoteAddress: clientAddress,
        trustedHeader: apiEnv.trustedProxyHeader,
      })}`, 60, 60_000
    );

    if (!allowed) {
      logApiTrace(
        {
          attemptId,
          component: "payments-callback",
          durationMs: 0,
          event: "payment.callback.refused",
          operation: "payments.callback",
          outcome: "error",
          reason: "rate-limited",
        }, "Payment callback rate limited"
      );

      return refuse();
    }
    try {
      return await deps.handleCallback(
        attemptId, request
      );
    } catch (error) {
      // The payment server answers every outcome itself; a throw here is unexpected. The SDK payment worker closes the attempt.
      logApiError(
        {
          attemptId,
          component: "payments-callback",
          durationMs: Math.max(
            0, Date.now() - startedAt
          ),
          event: "payment.callback.failed",
          operation: "payments.callback",
          outcome: "failure",
        }, error, "Payment callback failed"
      );

      return refuse();
    }
  };
}

export const handleSdkCallback = createSdkCallbackHandler({
  handleCallback: (attemptId, request) => paymentServer.handleCallback(
    attemptId, request
  ),
  resultBaseUrl: apiEnv.publicWebUrl,
});
