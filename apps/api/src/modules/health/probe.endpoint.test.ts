import assert from "node:assert/strict";
import test from "node:test";

import type { HealthManager, HealthReport } from "@nexload-sdk/healthcheck";

import { createApiHealthRouteHandlers } from "./probe.endpoint";

type RunArguments = Parameters<HealthManager["run"]>;

const report = {
  schemaVersion: "2.0",
  service: { name: "api", },
  scope: "diagnostics",
  status: "ok",
  observedAt: "2026-12-04T00:00:00.000Z",
  durationMs: 1,
  runtime: {},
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
} as unknown as HealthReport;

function createRoutes (token: string) {
  const calls: { scope: RunArguments[0], options: RunArguments[1] }[] = [];
  const manager = {
    run: async (
      scope: RunArguments[0], options?: RunArguments[1]
    ) => {
      calls.push({
        scope,
        options,
      });

      return report;
    },
  };

  return {
    calls,
    routes: createApiHealthRouteHandlers({
      manager,
      token,
    }),
  };
}

function routeOf (
  routes: ReturnType<typeof createApiHealthRouteHandlers>, path: string
) {
  const route = routes[path];

  if (!route) throw new Error(`Missing health route ${path}.`);

  return route;
}

const diagnosticsToken = "t".repeat(32);

test(
  "diagnostics answers 503 when no token is configured, with and without a header", async () => {
    const {
      calls, routes,
    } = createRoutes("");
    const bare = await routeOf(routes, "/health/diagnostics").GET(new Request("http://api/health/diagnostics"));
    const withHeader = await routeOf(routes, "/health/diagnostics").GET(new Request(
      "http://api/health/diagnostics", { headers: { authorization: "Bearer ", }, }
    ));

    assert.equal(
      bare.status, 503
    );
    assert.equal(
      withHeader.status, 503
    );
    assert.deepEqual(
      await bare.json(), {
        code: "HEALTHCHECK_TOKEN_MISSING",
        message: "Healthcheck token is not configured.",
      }
    );
    assert.equal(
      calls.length, 0
    );
  }
);

test(
  "diagnostics HEAD answers an empty 503 when no token is configured", async () => {
    const {
      calls, routes,
    } = createRoutes("");
    const response = await routeOf(routes, "/health/diagnostics").HEAD(new Request(
      "http://api/health/diagnostics", {
        method: "HEAD",
        headers: { authorization: "Bearer ", },
      }
    ));

    assert.equal(
      response.status, 503
    );
    assert.equal(
      await response.text(), ""
    );
    assert.equal(
      calls.length, 0
    );
  }
);

test(
  "diagnostics answers 401 for a wrong token", async () => {
    const {
      calls, routes,
    } = createRoutes(diagnosticsToken);
    const response = await routeOf(routes, "/health/diagnostics").GET(new Request(
      "http://api/health/diagnostics", { headers: { authorization: `Bearer ${"x".repeat(32)}`, }, }
    ));

    assert.equal(
      response.status, 401
    );
    assert.equal(
      calls.length, 0
    );
  }
);

test(
  "diagnostics answers 200 for the right token", async () => {
    const {
      calls, routes,
    } = createRoutes(diagnosticsToken);
    const response = await routeOf(routes, "/health/diagnostics").GET(new Request(
      "http://api/health/diagnostics", { headers: { authorization: `Bearer ${diagnosticsToken}`, }, }
    ));

    assert.equal(
      response.status, 200
    );
    assert.deepEqual(
      calls, [
        {
          scope: "diagnostics",
          options: undefined,
        }
      ]
    );
  }
);

test(
  "liveness does not override the profile of the manager", async () => {
    const {
      calls, routes,
    } = createRoutes(diagnosticsToken);

    await routeOf(routes, "/health/liveness").GET(new Request("http://api/health/liveness"));

    assert.deepEqual(
      calls.at(-1), {
        scope: "liveness",
        options: undefined,
      }
    );
  }
);

test(
  "readiness does not override the profile of the manager", async () => {
    const {
      calls, routes,
    } = createRoutes(diagnosticsToken);

    await routeOf(routes, "/health/readiness").GET(new Request("http://api/health/readiness"));

    assert.deepEqual(
      calls.at(-1), {
        scope: "readiness",
        options: undefined,
      }
    );
  }
);
