import {
  createHealthManager,
  httpCheck,
  shutdownCheck,
  timerLagCheck
} from "@nexload-sdk/healthcheck";
import {
  bunRuntimeAdapter,
  bunRuntimeInfoCheck,
  bunServerMetricsCheck,
  type BunServerLike
} from "@nexload-sdk/healthcheck-bun";

import { apiEnv } from "./env";

const healthCheck = createHealthManager({
  checks: [
    shutdownCheck(),
    timerLagCheck({ critical: false, scopes: ["diagnostics"], }),
    bunRuntimeInfoCheck({ scopes: ["diagnostics"], }),
    httpCheck(
      "cms.readiness", new URL(
        "/api/health/readyz", apiEnv.cmsUrl
      ), {
        expectedStatus: 200,
        scopes: [
          "readiness",
          "diagnostics"
        ],
        timeoutMs: 1_000,
      }
    )
  ],
  defaults: {
    concurrency: 4,
    profile: "summary",
    timeoutMs: 1_000,
  },
  profiles: {
    diagnostics: "diagnostics",
    liveness: "probe",
    readiness: "summary",
  },
  runtime: bunRuntimeAdapter(),
  service: {
    environment: apiEnv.nodeEnv,
    name: "api",
  },
});

export function registerApiServerHealthMetrics (server: BunServerLike) {
  healthCheck.register(bunServerMetricsCheck(server));
}

export default healthCheck;
