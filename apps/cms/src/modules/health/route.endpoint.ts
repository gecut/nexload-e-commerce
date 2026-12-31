import { cmsEnv } from "@/shared/lib";
import "server-only";

import { STRICT_READINESS_HTTP_STATUS_POLICY } from "@nexload-sdk/healthcheck";
import { createNextHealthRoute } from "@nexload-sdk/healthcheck-next";

import { cmsHealthCheck } from "./manager.service";

/** API and web wait 1 s for the readiness of the CMS; one slow optional check must not make them give up. */
const READINESS_BUDGET_MS = 800;

export const cmsLivenessRoute = createNextHealthRoute(cmsHealthCheck, {
  format: "summary",
  scope: "liveness",
});

export const cmsReadinessRoute = createNextHealthRoute(cmsHealthCheck, {
  budgetMs: READINESS_BUDGET_MS,
  format: "summary",
  httpStatus: STRICT_READINESS_HTTP_STATUS_POLICY,
  scope: "readiness",
});

/** Without a token the route answers 503 and runs no check, so a build needs no secret. */
export const cmsDiagnosticsRoute = createNextHealthRoute(cmsHealthCheck, {
  includeDetails: true,
  protect: { bearerToken: cmsEnv.healthcheckToken, onMissingToken: "unavailable" },
  scope: "diagnostics",
});
