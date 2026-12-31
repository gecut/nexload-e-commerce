import type { Payload } from "payload";

import { getPayload } from "payload";

import config from "@/payload.config";
import { cmsEnv } from "@/shared/lib";
import {
  createHealthManager,
  memoryCheck,
  runtimeInfoCheck,
  shutdownCheck,
  timerLagCheck,
} from "@nexload-sdk/healthcheck";
import {
  containerResourceCheck,
  nodeRuntimeAdapter,
} from "@nexload-sdk/healthcheck-node";
import { payloadHealthCheck } from "@nexload-sdk/healthcheck-payload";

import { meilisearchHealthChecks } from "./meilisearch-health-check.util";

const payloadClient: Pick<Payload, "find"> = {
  async find(args) {
    const payload = await getPayload({ config });

    return payload.find(args);
  },
};

export const cmsHealthCheck = createHealthManager({
  service: {
    name: "cms",
    environment: cmsEnv.nodeEnv,
  },
  runtime: nodeRuntimeAdapter(),
  // src/modules/health/shutdown.service.ts ends the process; this fails the readiness probe while the open requests finish.
  shutdownSignals: ["SIGTERM", "SIGINT"],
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
    payloadHealthCheck(payloadClient, {
      collection: "categories",
      limit: 1,
      depth: 0,
      scopes: ["readiness", "diagnostics"],
      timeoutMs: 1_000,
    }),
    ...meilisearchHealthChecks(cmsEnv.meilisearchUrl, cmsEnv.meilisearchApiKey),
  ],
});
