import type { HealthCheckDefinition } from "@nexload-sdk/healthcheck";

import { httpCheck } from "@nexload-sdk/healthcheck";

/**
 * Meilisearch readiness check. Search is configured only when both the URL
 * and the API key are set (the rule of `productIndex()`); otherwise no check
 * exists. Not critical: search degrades to Postgres when Meilisearch is down.
 */
export function meilisearchHealthChecks(
  meilisearchUrl: string,
  meilisearchApiKey: string,
): HealthCheckDefinition<string>[] {
  if (meilisearchUrl === "" || meilisearchApiKey === "") return [];

  return [
    httpCheck("meilisearch", new URL("/health", meilisearchUrl), {
      critical: false,
      scopes: ["readiness", "diagnostics"],
    }),
  ];
}
