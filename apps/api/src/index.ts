import logger from "@nexload-sdk/logger";

import { apiEnv } from "./lib/env";
import { createApiHealthRouteHandlers } from "./lib/health-routes";
import healthCheck, { registerApiServerHealthMetrics } from "./lib/healthcheck";
import { rpcHandler } from "./rpc";

const DEFAULT_PORT = 3002;
const DEFAULT_HOSTNAME = "0.0.0.0";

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

const server = Bun.serve({
  fetch: async (request) => {
    const { matched, response, } = await rpcHandler.handle(
      request, {
        context: {},
        prefix: "/rpc",
      }
    );
    return matched
      ? response
      : new Response(
        "Not found", { status: 404, }
      );
  },
  hostname: apiEnv.hostname ?? DEFAULT_HOSTNAME,
  port: resolvePort(apiEnv.port),
  routes: {
    "/": () => new Response("Nexload Commerce API"),
    ...healthRoutes,
  },
});

registerApiServerHealthMetrics(server);

async function shutdown (signal: string) {
  healthCheck.setShutdownState(
    true, signal
  );
  logger.warn(
    { signal, }, "Starting graceful shutdown"
  );
  await server.stop();
  logger.success(
    { signal, }, "API stopped"
  );
}

process.on(
  "SIGINT", () => void shutdown("SIGINT")
);
process.on(
  "SIGTERM", () => void shutdown("SIGTERM")
);

logger.success(
  { hostname: server.hostname, port: server.port, }, "Nexload Commerce API started"
);
