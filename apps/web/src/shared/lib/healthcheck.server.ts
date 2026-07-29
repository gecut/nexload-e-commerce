import {
  createHealthManager,
  httpCheck,
  memoryCheck,
  runtimeInfoCheck,
  shutdownCheck,
  timerLagCheck,
} from "@nexload-sdk/healthcheck";
import {
  containerResourceCheck,
  nodeRuntimeAdapter,
} from "@nexload-sdk/healthcheck-node";

import { webEnv } from "./env.server";

const healthCheck = createHealthManager({
  service: {
    name: "web",
    environment: webEnv.nodeEnv,
  },
  runtime: nodeRuntimeAdapter(),
  defaults: {
    timeoutMs: 1_000,
    concurrency: 8,
    profile: "summary",
  },
  profiles: {
    liveness: "probe",
    readiness: "summary",
    diagnostics: "diagnostics",
  },
  checks: [
    shutdownCheck(),
    memoryCheck({ scopes: ["diagnostics"], critical: false }),
    timerLagCheck({ scopes: ["diagnostics"], critical: false }),
    runtimeInfoCheck({ scopes: ["diagnostics"], critical: false }),
    containerResourceCheck({ scopes: ["diagnostics"] }),
    httpCheck("cms.readiness", new URL("/api/health/readyz", webEnv.cmsUrl), {
      scopes: ["readiness", "diagnostics"],
      timeoutMs: 1_000,
    }),
  ],
});

export default healthCheck;
