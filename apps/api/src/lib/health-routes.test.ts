import assert from "node:assert/strict";
import test from "node:test";

import type { HealthReport } from "@nexload-sdk/healthcheck";

const testEnv = process.env as Record<string, string | undefined>;

testEnv["NODE_ENV"] ??= "test";
testEnv["API_SESSION_SECRET"] ??= "test-jwt-secret";
testEnv["API_HEALTHCHECK_TOKEN"] ??= "test-healthcheck-token";
testEnv["CMS_URL"] ??= "http://localhost:3001";
testEnv["PAYMENT_CALLBACK_URL"]
  ??= "http://localhost:3002/rpc/payments/callback/zibal";
testEnv["PUBLIC_WEB_URL"] ??= "http://localhost:3000";
testEnv["ZIBAL_MERCHANT_ID"] ??= "zibal";

const sampleReport: HealthReport = {
  schemaVersion: "2.0",
  service: { name: "api", },
  scope: "readiness",
  status: "ok",
  observedAt: "2026-06-28T00:00:00.000Z",
  durationMs: 1,
  runtime: { name: "bun", },
  summary: {
    ok: 1,
    degraded: 0,
    unhealthy: 0,
    total: 1,
    criticalFailed: 0,
    nonCriticalFailed: 0,
  },
  checks: [],
  metrics: [],
};

test(
  "root API health route runs liveness and returns a summary", async () => {
    const { createApiHealthRouteHandlers, } = await import("./health-routes.ts");
    const seenScopes: string[] = [];
    const routes = createApiHealthRouteHandlers({
      manager: {
        run: async (scope) => {
          seenScopes.push(String(scope));
          return { ...sampleReport, scope, };
        },
      },
      token: "test-healthcheck-token",
    });
    const route = routes["/health"];

    assert.ok(route);
    const response = await route.GET(new Request("http://localhost/health"));
    const body = (await response.json()) as Record<string, unknown>;

    assert.equal(
      response.status, 200
    );
    assert.deepEqual(
      seenScopes, ["liveness"]
    );
    assert.equal(
      body.status, "ok"
    );
    assert.equal(
      body.scope, "liveness"
    );
    assert.equal(
      "checks" in body, false
    );
    assert.equal(
      "runtime" in body, false
    );
  }
);

test(
  "API health HEAD runs the same scope without a body", async () => {
    const { createApiHealthRouteHandlers, } = await import("./health-routes.ts");
    const seenScopes: string[] = [];
    const routes = createApiHealthRouteHandlers({
      manager: {
        run: async (scope) => {
          seenScopes.push(String(scope));
          return { ...sampleReport, scope, };
        },
      },
      token: "test-healthcheck-token",
    });
    const route = routes["/health/liveness"];

    assert.ok(route);
    const response = await route.HEAD(new Request(
      "http://localhost/health/liveness", { method: "HEAD", }
    ));

    assert.equal(
      response.status, 200
    );
    assert.equal(
      await response.text(), ""
    );
    assert.deepEqual(
      seenScopes, ["liveness"]
    );
  }
);

test(
  "API readiness is public and maps degraded to 503", async () => {
    const { createApiHealthRouteHandlers, } = await import("./health-routes.ts");
    const routes = createApiHealthRouteHandlers({
      manager: {
        run: async (scope) => ({
          ...sampleReport,
          scope,
          status: "degraded",
        }),
      },
      token: "test-healthcheck-token",
    });
    const route = routes["/health/readiness"];

    assert.ok(route);
    const response = await route.GET(new Request("http://localhost/health/readiness"));

    assert.equal(
      response.status, 503
    );
  }
);

test(
  "protected API diagnostics rejects missing and invalid bearer tokens", async () => {
    const { createApiHealthRouteHandlers, } = await import("./health-routes.ts");
    const routes = createApiHealthRouteHandlers({
      manager: { run: async () => sampleReport, },
      token: "test-healthcheck-token",
    });
    const route = routes["/health/diagnostics"];

    assert.ok(route);
    const missing = await route.GET(new Request("http://localhost/health/diagnostics"));
    const invalid = await route.GET(new Request(
      "http://localhost/health/diagnostics", { headers: { authorization: "Bearer incorrect-token", }, }
    ));

    assert.equal(
      missing.status, 401
    );
    assert.equal(
      invalid.status, 401
    );
  }
);

test(
  "protected API diagnostics suppresses raw errors and stacks", async () => {
    const { createApiHealthRouteHandlers, } = await import("./health-routes.ts");
    const report: HealthReport = {
      ...sampleReport,
      scope: "diagnostics",
      status: "degraded",
      checks: [
        {
          name: "dependency",
          scope: "diagnostics",
          status: "unhealthy",
          critical: false,
          observedAt: sampleReport.observedAt,
          durationMs: 1,
          timedOut: false,
          attempt: 1,
          metrics: {},
          details: { endpoint: "https://example.com/path?token=secret", },
          error: {
            code: "DEPENDENCY_FAILED",
            message: "raw provider error",
            causeMessage: "secret cause",
            stack: "secret stack",
          },
        }
      ],
    };
    const routes = createApiHealthRouteHandlers({
      manager: { run: async () => report, },
      token: "test-healthcheck-token",
    });
    const route = routes["/health/diagnostics"];

    assert.ok(route);
    const response = await route.GET(new Request(
      "http://localhost/health/diagnostics", { headers: { authorization: "Bearer test-healthcheck-token", }, }
    ));
    const body = await response.text();

    assert.equal(
      response.status, 200
    );
    assert.match(
      body, /Health check failed\./
    );
    assert.doesNotMatch(
      body, /raw provider error|secret cause|secret stack/
    );
    assert.doesNotMatch(
      body, /token=secret/
    );
  }
);
