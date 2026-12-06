import type { HealthManager, HealthScope } from "@nexload-sdk/healthcheck";

import { webEnv } from "@/shared/lib/server";
import "server-only";

import {
  STRICT_READINESS_HTTP_STATUS_POLICY,
  toHealthJson,
} from "@nexload-sdk/healthcheck";
import { createNextHealthRoute } from "@nexload-sdk/healthcheck-next";

import { webHealthCheck } from "./_manager.service.server";

const protectedRouteHeaders = {
  "cache-control": "no-store, max-age=0",
  "content-type": "application/json; charset=utf-8",
};

function missingTokenResponse(head = false) {
  return new Response(
    head
      ? null
      : JSON.stringify({
          code: "HEALTHCHECK_TOKEN_MISSING",
          message: "Healthcheck token is not configured.",
        }),
    {
      status: 503,
      headers: protectedRouteHeaders,
    },
  );
}

const sanitizedHealthCheck: HealthManager = {
  ...webHealthCheck,
  async run(scope, options) {
    const report = await webHealthCheck.run(scope, options);

    return toHealthJson(report, {
      includeDetails: true,
      redaction: {
        includeErrorMessage: false,
        includeStack: false,
      },
    });
  },
};

export function createWebHealthRoute(scope: HealthScope) {
  return createNextHealthRoute(webHealthCheck, {
    scope,
    format: "summary",
    httpStatus:
      scope === "readiness"
        ? STRICT_READINESS_HTTP_STATUS_POLICY
        : undefined,
    cache: "no-store",
  });
}

export function createProtectedWebHealthRoute(scope: HealthScope) {
  if (!webEnv.healthcheckToken) {
    return {
      GET: async () => missingTokenResponse(),
      HEAD: async () => missingTokenResponse(true),
    };
  }

  const route = createNextHealthRoute(sanitizedHealthCheck, {
    scope,
    format: "json",
    includeDetails: true,
    cache: "no-store",
    protect: { bearerToken: webEnv.healthcheckToken },
  });

  return {
    GET: route.GET,
    async HEAD(request: Request) {
      const response = await route.HEAD(request);

      return new Response(null, {
        status: response.status,
        headers: response.headers,
      });
    },
  };
}
