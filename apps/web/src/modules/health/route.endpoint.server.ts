import { webEnv } from "@/shared/lib/server";
import "server-only";

import { STRICT_READINESS_HTTP_STATUS_POLICY } from "@nexload-sdk/healthcheck";
import { createNextHealthRoute } from "@nexload-sdk/healthcheck-next";

import { webHealthCheck } from "./_manager.service.server";

export const webLivenessRoute = createNextHealthRoute(webHealthCheck, {
  format: "summary",
  scope: "liveness",
});

export const webReadinessRoute = createNextHealthRoute(webHealthCheck, {
  format: "summary",
  httpStatus: STRICT_READINESS_HTTP_STATUS_POLICY,
  scope: "readiness",
});

/** Without a token the route answers 503 and runs no check, so a build needs no secret. */
export const webDiagnosticsRoute = createNextHealthRoute(webHealthCheck, {
  includeDetails: true,
  protect: { bearerToken: webEnv.healthcheckToken, onMissingToken: "unavailable" },
  scope: "diagnostics",
});
