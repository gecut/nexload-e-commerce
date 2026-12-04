import type { PaymentResultOutcome } from "@repo/contracts/cms";

import type { PaymentResult } from "./complete-gateway-payment";

import { cms } from "../../lib/cms";
import { apiEnv } from "../../lib/env";
import { logApiError, logApiTrace } from "../../lib/logging";
import { clientIdentity, consumeRateLimit } from "../../middleware/rate-limit";
import { completeZibalPayment } from "./complete-gateway-payment";

export type ZibalCallbackDeps = {
  allow(request: Request, clientAddress: string | undefined): boolean
  complete(trackId: string): Promise<PaymentResult>
  recordGatewayFailure(input: { provider: "zibal", providerReference: string }): Promise<unknown>
  resultBaseUrl: string
};

function paymentResultResponse (
  baseUrl: string,
  outcome: PaymentResultOutcome,
  details: { orderId?: number | string | null, reason?: string | null } = {}
): Response {
  const location = new URL(
    "/payment/result", baseUrl
  );
  location.searchParams.set(
    "outcome", outcome
  );
  if (details.orderId !== undefined && details.orderId !== null) location.searchParams.set(
    "orderId", String(details.orderId)
  );
  if (details.reason) location.searchParams.set(
    "reason", details.reason
  );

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

async function recordFailure (
  deps: ZibalCallbackDeps, trackId: string
): Promise<void> {
  const startedAt = Date.now();

  try {
    await deps.recordGatewayFailure({ provider: "zibal", providerReference: trackId, });
  } catch (error) {
    // The payer still sees the cancelled page; the attempt expires with its order.
    logApiError(
      {
        component: "payments-callback",
        durationMs: Math.max(
          0, Date.now() - startedAt
        ),
        event: "payment.gateway_failure.record_failed",
        operation: "payments.callback.zibal",
        provider: "zibal",
      }, error, "Zibal gateway failure could not be recorded"
    );
  }
}

/** The Zibal return route: an unauthenticated GET, so the rate limit runs before any CMS call. */
export function createZibalCallbackHandler (deps: ZibalCallbackDeps): (request: Request, clientAddress: string | undefined) => Promise<Response> {
  return async (request, clientAddress) => {
    const startedAt = Date.now();
    const url = new URL(request.url);
    const trackId = url.searchParams.get("trackId");

    if (!trackId) {
      logApiTrace(
        {
          component: "payments-callback",
          durationMs: 0,
          event: "api.payment-callback",
          operation: "payments.callback.zibal",
          outcome: "error",
        }, "Zibal callback missing reference"
      );

      return paymentResultResponse(
        deps.resultBaseUrl, "error"
      );
    }
    if (!deps.allow(
      request, clientAddress
    )) {
      return paymentResultResponse(
        deps.resultBaseUrl, "error"
      );
    }
    // Only `success` marks a cancelled payment; Zibal `status` 1 (already verified, docs/operations/PAYMENTS.md) goes to the completer.
    if (url.searchParams.get("success") !== "1") {
      await recordFailure(
        deps, trackId
      );

      return paymentResultResponse(
        deps.resultBaseUrl, "cancelled"
      );
    }
    try {
      const result = await deps.complete(trackId);

      return paymentResultResponse(
        deps.resultBaseUrl, result.outcome, { orderId: result.orderId, reason: result.reason, }
      );
    } catch (error) {
      logApiError(
        {
          component: "payments-callback",
          durationMs: Math.max(
            0, Date.now() - startedAt
          ),
          event: "api.payment-callback",
          operation: "payments.callback.zibal",
        }, error, "Zibal callback verification failed"
      );

      return paymentResultResponse(
        deps.resultBaseUrl, "error"
      );
    }
  };
}

export const handleZibalCallback = createZibalCallbackHandler({
  allow: (request, clientAddress) => consumeRateLimit(
    `payment-callback:${clientIdentity({
      headers: request.headers,
      remoteAddress: clientAddress,
      trustedHeader: apiEnv.trustedProxyHeader,
    })}`, 60, 60_000
  ),
  complete: completeZibalPayment,
  recordGatewayFailure: (input) => cms.operations.payments.recordGatewayFailure(input),
  resultBaseUrl: apiEnv.publicWebUrl,
});
