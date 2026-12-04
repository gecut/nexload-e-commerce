import {
  configureServiceLogger,
  createServiceLogger,
  writeSuccess,
  writeWarn
} from "@repo/observability";

import { cms } from "./lib/cms";
import { apiEnv } from "./lib/env";
import { createApiHealthRouteHandlers } from "./lib/health-routes";
import healthCheck, { registerApiServerHealthMetrics } from "./lib/healthcheck";
import { withApiRequestLogging } from "./lib/logging";
import { logApiError, logApiTrace } from "./lib/logging";
import { clientIdentity, consumeRateLimit } from "./middleware/rate-limit";
import { completeZibalPayment } from "./modules/payments/complete-gateway-payment";
import { startVerificationReconciler } from "./modules/payments/verification-reconciler";
import { rpcHandler } from "./rpc";

configureServiceLogger("api");

const DEFAULT_PORT = 3002;
const lifecycleLogger = createServiceLogger(
  "api", "lifecycle"
);

function resolvePort (port: number | string | undefined): number {
  if (!port) return DEFAULT_PORT;
  if (typeof port === "number") return port;
  const parsed = Number.parseInt(
    port, 10
  );

  if (!Number.isInteger(parsed) || parsed < 1) throw new Error("PORT must be positive.");

  return parsed;
}

const healthRoutes = createApiHealthRouteHandlers({
  manager: healthCheck,
  token: apiEnv.healthcheckToken,
});

function paymentResultResponse (
  outcome: string,
  details: { orderId?: number | string | null, reason?: string | null } = {}
): Response {
  const location = new URL(
    "/payment/result", apiEnv.publicWebUrl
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

function callbackIdentity (request: Request, clientAddress: string | undefined): string {
  return clientIdentity({
    headers: request.headers,
    remoteAddress: clientAddress,
    trustedHeader: apiEnv.trustedProxyHeader,
  });
}

async function recordZibalGatewayFailure (trackId: string): Promise<void> {
  const startedAt = Date.now();

  try {
    await cms.operations.payments.recordGatewayFailure({ provider: "zibal", providerReference: trackId, });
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

async function handleZibalCallback (
  request: Request, clientAddress: string | undefined
): Promise<Response> {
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

    return paymentResultResponse("invalid");
  }
  // The limit runs before any CMS call: the callback is an unauthenticated GET.
  if (!consumeRateLimit(
    `payment-callback:${callbackIdentity(request, clientAddress)}`, 60, 60_000
  )) {
    return paymentResultResponse("error");
  }
  // Only `success` marks a cancelled payment; Zibal `status` 1 (already verified, docs/operations/PAYMENTS.md) goes to the completer.
  if (url.searchParams.get("success") !== "1") {
    await recordZibalGatewayFailure(trackId);

    return paymentResultResponse("cancelled");
  }
  try {
    const result = await completeZibalPayment(trackId);

    return paymentResultResponse(
      result.outcome, { orderId: result.orderId, reason: result.reason, }
    );
  } catch (error) {
    logApiError(
      {
        component: "payments-callback",
        durationMs: 0,
        event: "api.payment-callback",
        operation: "payments.callback.zibal",
      }, error, "Zibal callback verification failed"
    );

    return paymentResultResponse("error");
  }
}

const server = Bun.serve({
  fetch: (request, server) => withApiRequestLogging(
    request, async () => {
      const url = new URL(request.url);
      const clientAddress = server.requestIP(request)?.address;

      if (request.method === "GET" && url.pathname === "/rpc/payments/callback/zibal") {
        return handleZibalCallback(
          request, clientAddress
        );
      }
      const { matched, response, } = await rpcHandler.handle(
        request, {
          context: { clientAddress, },
          prefix: "/rpc",
        }
      );

      return matched
        ? response
        : new Response(
          "Not found", { status: 404, }
        );
    }
  ),
  hostname: apiEnv.hostname,
  port: resolvePort(apiEnv.port),
  routes: {
    "/": (request) => withApiRequestLogging(
      request, async () => new Response("Nexload Commerce API")
    ),
    ...healthRoutes,
  },
});

registerApiServerHealthMetrics(server);

const verificationReconciler = startVerificationReconciler({ intervalMs: 60_000, });

async function shutdown (signal: string) {
  const startedAt = Date.now();
  healthCheck.setShutdownState(
    true, signal
  );
  writeWarn(
    lifecycleLogger, { event: "api.lifecycle", signal, }, "Starting graceful shutdown"
  );
  try {
    verificationReconciler.stop();
    await server.stop();
    writeSuccess(
      lifecycleLogger, {
        durationMs: Math.max(
          0, Date.now() - startedAt
        ),
        event: "api.lifecycle",
        signal,
      }, "API stopped"
    );
  } catch (error) {
    logApiError(
      {
        component: "lifecycle",
        durationMs: Math.max(
          0, Date.now() - startedAt
        ),
        event: "api.lifecycle",
        operation: "api.shutdown",
        signal,
      }, error, "API graceful shutdown failed"
    );
    throw error;
  }
}

process.on(
  "SIGINT", () => void shutdown("SIGINT")
);
process.on(
  "SIGTERM", () => void shutdown("SIGTERM")
);

writeSuccess(
  lifecycleLogger, {
    event: "api.lifecycle",
    hostname: server.hostname,
    port: server.port,
  }, "Nexload Commerce API started"
);
