import type { HealthManager } from "@nexload-sdk/healthcheck";

import { withApiRequestLogging } from "@/shared/lib";
import { STRICT_READINESS_HTTP_STATUS_POLICY } from "@nexload-sdk/healthcheck";
import { createHealthRoute } from "@nexload-sdk/healthcheck-bun";

type ApiHealthRoute = ReturnType<typeof createHealthRoute>;

/** A successful probe is not logged: probes come every few seconds. */
function instrumentHealthRoute (route: ApiHealthRoute): ApiHealthRoute {
  return {
    GET: (request) => withApiRequestLogging(
      request, async () => route.GET(request), { logSuccess: false, }
    ),
    HEAD: (request) => withApiRequestLogging(
      request, async () => route.HEAD(request), { logSuccess: false, }
    ),
  };
}

export function createApiHealthRouteHandlers (options: {
  manager: Pick<HealthManager, "run">
  /** Empty: diagnostics answer 503 and run no check. */
  token: string
}): Record<string, ApiHealthRoute> {
  const liveness = instrumentHealthRoute(createHealthRoute(
    options.manager, { format: "summary", scope: "liveness", }
  ));

  return {
    "/health": liveness,
    "/health/diagnostics": instrumentHealthRoute(createHealthRoute(
      options.manager, {
        includeDetails: true,
        protect: { bearerToken: options.token, onMissingToken: "unavailable", },
        scope: "diagnostics",
      }
    )),
    "/health/liveness": liveness,
    "/health/readiness": instrumentHealthRoute(createHealthRoute(
      options.manager, {
        format: "summary",
        httpStatus: STRICT_READINESS_HTTP_STATUS_POLICY,
        scope: "readiness",
      }
    )),
  };
}
