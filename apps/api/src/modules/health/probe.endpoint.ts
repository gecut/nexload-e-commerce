import type {
  HealthHttpStatusPolicy,
  HealthManager,
  HealthReport,
  HealthScope
} from "@nexload-sdk/healthcheck";

import { withApiRequestLogging } from "@/shared/lib";
import {
  DEFAULT_HTTP_STATUS_POLICY,
  statusToHttpStatus,
  STRICT_READINESS_HTTP_STATUS_POLICY,
  toHealthJson
} from "@nexload-sdk/healthcheck";

type ApiHealthRouteHandler = (request: Request) => Promise<Response> | Response;

interface ApiHealthRoute {
  GET: ApiHealthRouteHandler
  HEAD: ApiHealthRouteHandler
}

interface ApiHealthRouteOptions {
  manager: Pick<HealthManager, "run">
  token: string
}

interface HealthResponseOptions {
  head?: boolean
  includeDetails?: boolean
  httpStatus?: HealthHttpStatusPolicy
}

function jsonResponse (
  body: unknown,
  status: number,
  headers?: Record<string, string>,
  head = false
) {
  const responseHeaders = {
    "cache-control": "no-store, max-age=0",
    "content-type": "application/json; charset=utf-8",
    ...headers,
  };

  if (head) return new Response(
    null, { status, headers: responseHeaders, }
  );

  return Response.json(
    body, { status, headers: responseHeaders, }
  );
}

function extractBearerToken (request: Request): string | undefined {
  const authorization = request.headers.get("authorization");

  if (!authorization?.startsWith("Bearer ")) return undefined;

  return authorization.slice("Bearer ".length).trim();
}

function constantTimeEquals (
  input: string, expected: string
) {
  const encoder = new TextEncoder();
  const inputBytes = encoder.encode(input);
  const expectedBytes = encoder.encode(expected);
  const length = Math.max(
    inputBytes.length, expectedBytes.length
  );
  let mismatch = inputBytes.length === expectedBytes.length ? 0 : 1;

  for (let index = 0; index < length; index += 1) {
    mismatch |= (inputBytes[index] ?? 0) ^ (expectedBytes[index] ?? 0);
  }

  return mismatch === 0;
}

function isAuthorized (
  request: Request, token: string
) {
  return constantTimeEquals(
    extractBearerToken(request) ?? "", token
  );
}

function unauthorized (head = false) {
  return jsonResponse(
    { status: "unauthorized", }, 401, undefined, head
  );
}

function summary (report: HealthReport) {
  return {
    status: report.status,
    scope: report.scope,
    observedAt: report.observedAt,
    durationMs: report.durationMs,
    summary: report.summary,
  };
}

async function runHealthScope (
  manager: Pick<HealthManager, "run">,
  scope: HealthScope,
  options: HealthResponseOptions = {}
) {
  const report = await manager.run(scope);
  const body = options.includeDetails
    ? toHealthJson(
      report, {
        includeDetails: true,
        redaction: {
          includeErrorMessage: false,
          includeStack: false,
        },
      }
    )
    : summary(report);

  return jsonResponse(
    body, statusToHttpStatus(
      report.status, options.httpStatus ?? DEFAULT_HTTP_STATUS_POLICY
    ), {
      "x-health-status": report.status,
      "x-health-scope": scope,
      "x-health-service": report.service.name,
    }, options.head
  );
}

function healthRoute (
  manager: Pick<HealthManager, "run">,
  scope: HealthScope,
  options: Omit<HealthResponseOptions, "head"> = {}
): ApiHealthRoute {
  return {
    GET: () => runHealthScope(
      manager, scope, options
    ),
    HEAD: () => runHealthScope(
      manager, scope, { ...options, head: true, }
    ),
  };
}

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

function tokenMissing (head = false) {
  return jsonResponse(
    {
      code: "HEALTHCHECK_TOKEN_MISSING",
      message: "Healthcheck token is not configured.",
    }, 503, undefined, head
  );
}

function protectedHealthRoute (
  manager: Pick<HealthManager, "run">,
  token: string
): ApiHealthRoute {
  return {
    GET: (request) => {
      if (token === "") return tokenMissing();

      if (!isAuthorized(
        request, token
      )) return unauthorized();

      return runHealthScope(
        manager, "diagnostics", { includeDetails: true, }
      );
    },
    HEAD: (request) => {
      if (token === "") return tokenMissing(true);

      if (!isAuthorized(
        request, token
      )) return unauthorized(true);

      return runHealthScope(
        manager, "diagnostics", {
          includeDetails: true,
          head: true,
        }
      );
    },
  };
}

export function createApiHealthRouteHandlers (options: ApiHealthRouteOptions): Record<string, ApiHealthRoute> {
  const liveness = instrumentHealthRoute(healthRoute(
    options.manager, "liveness"
  ));
  const readiness = instrumentHealthRoute(healthRoute(
    options.manager, "readiness", { httpStatus: STRICT_READINESS_HTTP_STATUS_POLICY, }
  ));

  return {
    "/health": liveness,
    "/health/liveness": liveness,
    "/health/readiness": readiness,
    "/health/diagnostics": instrumentHealthRoute(protectedHealthRoute(
      options.manager, options.token
    )),
  } satisfies Record<string, ApiHealthRoute>;
}
