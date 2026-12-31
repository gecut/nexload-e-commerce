import { apiEnv } from "@/shared/lib";
import {
  createHealthManager,
  defineHealthCheck,
  httpCheck,
  shutdownCheck,
  timerLagCheck
} from "@nexload-sdk/healthcheck";
import {
  bunRuntimeAdapter,
  bunRuntimeInfoCheck,
  type BunServerLike,
  bunServerMetricsCheck
} from "@nexload-sdk/healthcheck-bun";

export const apiHealthCheck = createHealthManager({
  checks: [
    shutdownCheck(),
    timerLagCheck({ critical: false, scopes: ["diagnostics"], }),
    bunRuntimeInfoCheck({ scopes: ["diagnostics"], }),
    httpCheck(
      "cms.readiness", new URL(
        "/api/health/readyz", apiEnv.cmsUrl
      ), {
        expectedStatus: 200,
        method: "HEAD",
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

/** A pass that runs longer than this hangs: a full batch of a worker ends well below it. */
const HANGING_PASS_MS = 120_000;

interface WorkerLike {
  status (): {
    lastPass: { outcome: string } | null
    runningSince: null | string
    state: string
  }
}

/** Never critical: a restart of the API does not bring the CMS or a provider back. */
function workerCheck (name: string, worker: WorkerLike) {
  return defineHealthCheck({
    critical: false,
    name,
    run (context) {
      const { lastPass, runningSince, state, } = worker.status();
      const isHanging = runningSince !== null && Date.now() - Date.parse(runningSince) > HANGING_PASS_MS;
      const isDegraded = state !== "started" || isHanging || lastPass?.outcome === "failure";

      return context.result({
        details: { isHanging, lastOutcome: lastPass?.outcome ?? null, state, },
        status: isDegraded ? "degraded" : "ok",
      });
    },
    scopes: ["diagnostics"],
  });
}

/** Adds what exists only after the start: the server and the background workers. */
export function registerApiRuntimeChecks (runtime: {
  paymentWorker: WorkerLike
  server: BunServerLike
  smsWorker: WorkerLike
}) {
  apiHealthCheck.register(bunServerMetricsCheck(runtime.server));
  apiHealthCheck.register(workerCheck("payment.worker", runtime.paymentWorker));
  apiHealthCheck.register(workerCheck("sms.worker", runtime.smsWorker));
}
