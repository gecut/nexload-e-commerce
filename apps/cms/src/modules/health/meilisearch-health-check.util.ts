import type { HealthCheckDefinition } from "@nexload-sdk/healthcheck";

import { httpCheck } from "@nexload-sdk/healthcheck";

/**
 * Meilisearch readiness check. Empty URL disables search, so no check exists.
 * Not critical: search degrades to Postgres when Meilisearch is down.
 */
export function meilisearchHealthChecks(
  meilisearchUrl: string,
): HealthCheckDefinition<string>[] {
  if (meilisearchUrl === "") return [];

  return [
    {
      ...httpCheck("meilisearch", new URL("/health", meilisearchUrl), {
        scopes: ["readiness", "diagnostics"],
        timeoutMs: 1_000,
      }),
      critical: false,
    },
  ];
}
