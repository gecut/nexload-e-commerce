# Health and invalidation

## Health endpoints

All services use `@nexload-sdk/healthcheck` 5. Each service builds one manager with `createHealthManager({ service, runtime, defaults, profiles, checks })` and exposes dependency-free liveness, strict readiness and protected diagnostics.

| Service | Manager | Runtime adapter | Routes |
| --- | --- | --- | --- |
| `apps/cms` | `apps/cms/src/lib/healthcheck.ts` | `nodeRuntimeAdapter()` from `@nexload-sdk/healthcheck-node` | `/api/health`, `/api/health/livez`, `/api/health/readyz`, `/api/health/diagnostics` |
| `apps/web` | `apps/web/src/shared/lib/healthcheck.server.ts` | `nodeRuntimeAdapter()` | `/api/health/livez`, `/api/health/readyz`, `/api/health/diagnostics` |
| `apps/api` | `apps/api/src/lib/healthcheck.ts` | `bunRuntimeAdapter()` from `@nexload-sdk/healthcheck-bun` | `/health`, `/health/liveness`, `/health/readiness`, `/health/diagnostics` |

Scopes and profiles:

- Every manager maps the `liveness` scope to the `probe` profile, `readiness` to `summary` and `diagnostics` to `diagnostics`. The default check timeout is 1000 ms.
- Liveness runs `shutdownCheck()` only. It has no dependency check.
- Readiness adds the dependency check: `payloadHealthCheck` on the `categories` collection (`limit: 1`, `depth: 0`) in CMS; `httpCheck("cms.readiness", …/api/health/readyz)` in API and Web.
- Diagnostics adds non-critical runtime checks: `memoryCheck`, `timerLagCheck`, `runtimeInfoCheck` and `containerResourceCheck` in CMS and Web; `timerLagCheck`, `bunRuntimeInfoCheck` and `bunServerMetricsCheck` in API.

Route wiring:

- CMS and Web create routes with `createNextHealthRoute` from `@nexload-sdk/healthcheck-next` (`apps/cms/src/lib/health-routes.ts`, `apps/web/src/shared/lib/health-routes.server.ts`). Responses use `cache: "no-store"`.
- API builds its Bun route handlers in `apps/api/src/lib/health-routes.ts` with `statusToHttpStatus` and `toHealthJson` from `@nexload-sdk/healthcheck`.
- Readiness uses `STRICT_READINESS_HTTP_STATUS_POLICY`.
- Diagnostics require a bearer token and fail closed: without a configured token the CMS and Web routes return 503 with `HEALTHCHECK_TOKEN_MISSING`. Diagnostics output goes through `toHealthJson` with error messages and stacks removed.

Not implemented: Prometheus and OpenTelemetry export (`@nexload-sdk/healthcheck-prometheus`, `@nexload-sdk/healthcheck-otel`). Planned — see `docs/superpowers/plans/2026-12-03-nexload-ecosystem-bigbang.md`.

## Cache invalidation

Current flow (implemented):

1. A CMS collection hook from `apps/cms/src/modules/integration/cache-invalidation.hooks.ts` writes an `outbox-events` record of type `cache.invalidate` in the same transaction as the change. Seed writes (`context.seed === true`) are skipped.
2. The job in `apps/cms/src/jobs/outbox-delivery.task.ts` claims pending events and posts each one to the Web revalidation endpoint. It signs `timestamp.nonce.body` with HMAC-SHA256 and `WEB_REVALIDATION_SECRET`, and retries a failed event up to 10 attempts.
3. `apps/web/src/app/api/revalidate/route.ts` validates the timestamp (60 s window), the nonce, the signature and the complete event body, then calls `revalidateTag` for the derived tags.

CMS invalidation events are semantic and contain no Next.js cache tags. The initial one-replica model keeps replay state in process memory.

Planned flow — see `docs/superpowers/plans/2026-12-03-nexload-ecosystem-bigbang.md`: `createRevalidator` with `hooks()` and `globalHooks()` from `@nexload-sdk/payload-revalidate` in CMS, and the receiver from `@nexload-sdk/payload-revalidate/next` in Web. `@nexload-sdk/payload-revalidate` has no durable delivery queue, and D4 option A is not approved, so the outbox flow remains in place.

## Rate limits

API rate-limit counters live in process memory, so one API replica is assumed; the client address comes from the socket unless `API_TRUSTED_PROXY_HEADER` names the header that the edge proxy sets. The trusted header is read on every request, so the API must be reachable only through the edge proxy that sets it. With `x-forwarded-for` the API uses the last entry, which the proxy appended.

## Service logging

Web, API, and CMS use `@nexload-sdk/logger` through the shared `@repo/observability` policy. Production output is structured JSON. Each log carries stable `service`, `component`, and `event` fields.

- Normal traffic is quiet at the default level. Set `LOG_LEVEL=TRACE` temporarily during an incident to emit one completion event for each meaningful HTTP request, operation, provider call, or scheduled job.
- `x-trace-id` is validated or replaced with a UUID, returned by API/CMS HTTP boundaries, and propagated across Browser -> API -> CMS and CMS -> Web invalidation calls.
- Handled 4xx responses remain low-noise `TRACE` events with `outcome: "error"`. Exceptions, transport failures, and 5xx responses emit `ERROR` events with bounded `name`, `message`, `stack`, `cause`, `code`, and `status` data plus safe operation metadata.
- Authorization, cookies, OTPs, passwords, phone numbers, email addresses, request bodies, operation input/output, provider payloads, callback values, merchant values, and URL queries are never accepted as context fields. Error text also receives bounded defensive redaction.
- Successful health probes are intentionally not traced. Failed Bun API probes are logged at the HTTP boundary; thrown Next/Payload request failures are captured by the Next instrumentation or Payload boundary.

Useful incident filters are `traceId`, `service`, `event`, `operation`, and `job`. Do not enable `TRACE` permanently unless the resulting volume and retention have been reviewed.
