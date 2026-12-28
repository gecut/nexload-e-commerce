import {
  configureServiceLogger,
  createServiceLogger,
  writeSuccess,
  writeWarn
} from "@repo/observability";

import { ARTWORK_DOWNLOAD_PATH, handleArtworkDownload } from "./modules/custom-orders";
import {
  apiHealthCheck,
  createApiHealthRouteHandlers,
  registerApiServerHealthMetrics
} from "./modules/health";
import {
  handlePaymentResult,
  handleSdkCallback,
  PAYMENT_RESULT_PATH,
  paymentServer,
  SDK_CALLBACK_PATH
} from "./modules/payments";
import { handleReturnPhoto, RETURN_CREATE_PATH, RETURN_PHOTO_PATH } from "./modules/returns";
import { smsServer, startCreditJob } from "./modules/sms";
import { rpcHandler } from "./routes/rpc";
import { apiEnv, logApiError, withApiRequestLogging } from "./shared/lib";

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
      const artworkDownload = request.method === "GET" ? ARTWORK_DOWNLOAD_PATH.exec(url.pathname) : null;

      if (artworkDownload) {
        return handleArtworkDownload(
          request, Number(artworkDownload[1])
        );
      }
      const returnPhoto = request.method === "GET" ? RETURN_PHOTO_PATH.exec(url.pathname) : null;

      if (returnPhoto) {
        return handleReturnPhoto(
          request, Number(returnPhoto[1])
        );
      }
      // By default Bun may close a connection that is silent for 10 seconds; the CMS call of this route may take 30.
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

registerApiServerHealthMetrics(server);

const paymentWorker = paymentServer.worker();

paymentWorker.start();
const smsWorker = smsServer.worker({ intervalMs: 10_000, });

smsWorker.start();
const smsCreditJob = startCreditJob({ intervalMs: 15 * 60_000, });

async function shutdown (signal: string) {
  const startedAt = Date.now();
  apiHealthCheck.setShutdownState(
    true, signal
  );
  writeWarn(
    lifecycleLogger, { event: "api.lifecycle", signal, }, "Starting graceful shutdown"
  );
  try {
    // Order matters: stop taking requests first (in-flight ones finish), so no request starts work after its worker
    // has gone; then stop the background workers one by one, each awaited until its current pass ends.
    await server.stop();
    await smsWorker.stop();
    await smsCreditJob.stop();
    await paymentWorker.stop();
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
