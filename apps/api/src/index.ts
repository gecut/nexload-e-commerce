import {
  configureServiceLogger,
  createServiceLogger,
  writeSuccess,
  writeWarn
} from "@repo/observability";

import {
  apiHealthCheck,
  createApiHealthRouteHandlers,
  registerApiRuntimeChecks
} from "./modules/health";
import {
  handlePaymentResult,
  handleSdkCallback,
  PAYMENT_IDLE_TIMEOUT_SECONDS,
  PAYMENT_RESULT_PATH,
  PAYMENT_START_PATH,
  paymentServer,
  SDK_CALLBACK_PATH
} from "./modules/payments";
import { handleReturnPhoto, RETURN_CREATE_PATH, RETURN_PHOTO_PATH } from "./modules/returns";
import { smsServer, startCreditJob } from "./modules/sms";
import { rpcHandler } from "./routes/rpc";
import { apiEnv, logApiError, withApiJobLogging, withApiRequestLogging } from "./shared/lib";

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
  manager: apiHealthCheck,
  token: apiEnv.healthcheckToken,
});

const server = Bun.serve({
  fetch: (request, server) => withApiRequestLogging(
    request, async () => {
      const url = new URL(request.url);
      const clientAddress = server.requestIP(request)?.address;

      const sdkCallback = request.method === "GET" || request.method === "POST"
        ? SDK_CALLBACK_PATH.exec(url.pathname)
        : null;

      // By default Bun closes a connection that is silent for 10 seconds; the gateway and the CMS may take longer.
      if (sdkCallback?.[1] || request.method === "POST" && url.pathname === PAYMENT_START_PATH) server.timeout(
        request, PAYMENT_IDLE_TIMEOUT_SECONDS
      );
      if (sdkCallback?.[1]) {
        return handleSdkCallback(
          request, sdkCallback[1], clientAddress
        );
      }
      if (request.method === "GET" && url.pathname === PAYMENT_RESULT_PATH) {
        return handlePaymentResult(
          request, clientAddress
        );
      }
      const returnPhoto = request.method === "GET" ? RETURN_PHOTO_PATH.exec(url.pathname) : null;

      if (returnPhoto) {
        return handleReturnPhoto(
          request, Number(returnPhoto[1])
        );
      }
      // The CMS call of this route may take 30 seconds.
      if (request.method === "POST" && RETURN_CREATE_PATH.test(url.pathname)) server.timeout(
        request, 40
      );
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

const paymentWorker = paymentServer.worker({ runPass: (pass) => withApiJobLogging("payment-worker", pass), });

paymentWorker.start();
const smsWorker = smsServer.worker({ intervalMs: 10_000, runPass: (pass) => withApiJobLogging("sms-worker", pass), });

smsWorker.start();
registerApiRuntimeChecks({ paymentWorker, server, smsWorker, });
const smsCreditJob = startCreditJob({ intervalMs: 15 * 60_000, });

/** The load balancer still sends requests until its next readiness probe; nobody waits for it outside production. */
const DRAIN_MS = apiEnv.nodeEnv === "production" ? 5_000 : 0;
/** One limit for the server and all workers. With the drain and the last SMS records it stays below the 30 s grace time. */
const STOP_LIMIT_MS = 15_000;

/** Waits for the open requests, and cuts them off at the limit. */
async function stopServer () {
  const limit = setTimeout(
    () => void server.stop(true), STOP_LIMIT_MS
  );

  await server.stop();
  clearTimeout(limit);
}

async function shutdown (signal: string) {
  const startedAt = Date.now();
  apiHealthCheck.setShutdownState(
    true, signal
  );
  writeWarn(
    lifecycleLogger, { event: "api.lifecycle", signal, }, "Starting graceful shutdown"
  );
  try {
    await Bun.sleep(DRAIN_MS);
    // All at the same time: one after another, the waits add up to more than the container gets.
    await Promise.all([
      stopServer(),
      smsWorker.stop({ timeoutMs: STOP_LIMIT_MS, }),
      smsCreditJob.stop(),
      paymentWorker.stop({ timeoutMs: STOP_LIMIT_MS, })
    ]);
    // A request that was still open can have sent a login code; its record may still be on the way to the CMS.
    await smsServer.flush();
    apiHealthCheck.dispose();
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

let closing: Promise<void> | undefined;

// `on` and not `once`: without a listener a second signal would end the process at once.
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(
  signal, () => {
    closing ??= shutdown(signal);
  }
);

writeSuccess(
  lifecycleLogger, {
    event: "api.lifecycle",
    hostname: server.hostname,
    port: server.port,
  }, "Nexload Commerce API started"
);
