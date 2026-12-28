# Health and invalidation

## Health endpoints

All services use `@nexload-sdk/healthcheck` 5. Each service builds one manager with `createHealthManager({ service, runtime, defaults, profiles, checks })` and exposes dependency-free liveness, strict readiness and protected diagnostics.

| Service | Manager | Runtime adapter | Routes |
| --- | --- | --- | --- |
| `apps/cms` | `apps/cms/src/modules/health/manager.service.ts` | `nodeRuntimeAdapter()` from `@nexload-sdk/healthcheck-node` | `/api/health`, `/api/health/livez`, `/api/health/readyz`, `/api/health/diagnostics` |
| `apps/web` | `apps/web/src/modules/health/_manager.service.server.ts` | `nodeRuntimeAdapter()` | `/api/health/livez`, `/api/health/readyz`, `/api/health/diagnostics` |
| `apps/api` | `apps/api/src/modules/health/manager.service.ts` | `bunRuntimeAdapter()` from `@nexload-sdk/healthcheck-bun` | `/health`, `/health/liveness`, `/health/readiness`, `/health/diagnostics` |

Scopes and profiles:

- Every manager maps the `liveness` scope to the `probe` profile, `readiness` to `summary` and `diagnostics` to `diagnostics`. The default check timeout is 1000 ms.
- Liveness runs `shutdownCheck()` only. It has no dependency check.
- Readiness adds the dependency check: `payloadHealthCheck` on the `categories` collection (`limit: 1`, `depth: 0`) in CMS; `httpCheck("cms.readiness", …/api/health/readyz)` in API and Web.
- Diagnostics adds non-critical runtime checks: `memoryCheck`, `timerLagCheck`, `runtimeInfoCheck` and `containerResourceCheck` in CMS and Web; `timerLagCheck`, `bunRuntimeInfoCheck` and `bunServerMetricsCheck` in API.

Route wiring:

- CMS and Web create routes with `createNextHealthRoute` from `@nexload-sdk/healthcheck-next` (`apps/cms/src/modules/health/route.endpoint.ts`, `apps/web/src/modules/health/route.endpoint.server.ts`). Responses use `cache: "no-store"`.
- API builds its Bun route handlers in `apps/api/src/modules/health/probe.endpoint.ts` with `statusToHttpStatus` and `toHealthJson` from `@nexload-sdk/healthcheck`.
- Readiness uses `STRICT_READINESS_HTTP_STATUS_POLICY`.
- Diagnostics require a bearer token and fail closed: without a configured token the CMS and Web routes return 503 with `HEALTHCHECK_TOKEN_MISSING`. Diagnostics output goes through `toHealthJson` with error messages and stacks removed.

Not implemented: Prometheus and OpenTelemetry export (`@nexload-sdk/healthcheck-prometheus`, `@nexload-sdk/healthcheck-otel`). Planned — see `docs/superpowers/plans/2026-12-03-nexload-ecosystem-bigbang.md`.

## Cache invalidation

Current flow (implemented with `@nexload-sdk/payload-revalidate` 1.0.0):

1. Collection and global hooks from the single revalidator in `apps/cms/src/modules/integration/revalidation.adapter.ts` (`revalidator.hooks()` and `revalidator.globalHooks()`) compute cache tags with the rules in `apps/cms/src/modules/integration/cache-tags.util.ts`. Drafts and inactive documents produce no tags. Seed and bulk writes pass `context: { skipRevalidate: true }`, and so does the stored SMS credit. A save of the SMS settings sends `catalog`, because product pages offer the back-in-stock request only while that message is on.
2. The hooks batch the tags per transaction. `afterCommitPlugin` (installed by `nexloadPreset`) sends the batch once the transaction commits; a rollback discards it.
3. The CMS sends one signed `POST` to `${WEB_URL}/api/revalidate`. The body is signed with HMAC-SHA256 and `WEB_REVALIDATION_SECRET`.
4. `apps/web/src/modules/content/revalidate.endpoint.server.ts` (mounted at `apps/web/src/app/api/revalidate/route.ts`) uses `createRevalidateHandler` from `@nexload-sdk/payload-revalidate/next`. It checks the method, content type, body size, signature and the 60-second timestamp window, then calls `revalidateTag(tag, "max")` for each tag.

Verified end to end on 2026-12-04: a committed variant price update reached `next dev` as a signed `POST /api/revalidate` answered `200` with tags `catalog`, `products`, `product-id:<id>`; a committed product update added `product:<slug>` for the new and previous slug.

The tag map shared by the CMS rules and the Web loaders is `packages/contracts/src/modules/cache/tags.constants.ts` (`@repo/contracts/cache-tags`).

Accepted risks:

- Delivery is not durable. A CMS stop between the commit and the send loses the invalidation. The entry stays stale until its cache profile revalidates it, and it can be served stale up to the profile `expire`. Values from `cacheLife` in `apps/web/next.config.ts`: `catalog` revalidates after 300 seconds and expires after 3600 seconds; `content` revalidates after 3600 seconds and expires after 86400 seconds.
- The receiver keeps no nonce replay cache. A replayed request inside the 60-second window only repeats an idempotent invalidation.

## Rate limits

API rate-limit counters live in process memory, so one API replica is assumed; the client address comes from the socket unless `API_TRUSTED_PROXY_HEADER` names the header that the edge proxy sets. The trusted header is read on every request, so the API must be reachable only through the edge proxy that sets it. With `x-forwarded-for` the API uses the last entry, which the proxy appended.

## Service logging

Web, API, and CMS use `@nexload-sdk/logger` through the shared `@repo/observability` policy. Production output is structured JSON. Each log carries stable `service`, `component`, and `event` fields.

- Normal traffic is quiet at the default level. Set `LOG_LEVEL=TRACE` temporarily during an incident to emit one completion event for each meaningful HTTP request, operation, provider call, or scheduled job.
- `x-trace-id` is validated or replaced with a UUID, returned by API/CMS HTTP boundaries, and propagated across Browser -> API -> CMS and CMS -> Web invalidation calls.
- The API logs a refused request once, with its code and without a stack: `warn` for every answer below 500, and `debug` for `BAD_REQUEST` (`logApiRefusal`, event `api.procedure`). The HTTP line of the same request stays a `TRACE` event with `outcome: "error"`. Exceptions, transport failures, and 5xx responses emit `ERROR` events with bounded `name`, `message`, `stack`, `cause`, `code`, and `status` data plus safe operation metadata.
- Authorization, cookies, OTPs, passwords, phone numbers, email addresses, request bodies, operation input/output, provider payloads, callback values, merchant values, and URL queries are never accepted as context fields. Error text also receives bounded defensive redaction.
- Successful health probes are intentionally not traced. Failed Bun API probes are logged at the HTTP boundary; thrown Next/Payload request failures are captured by the Next instrumentation or Payload boundary.

Useful incident filters are `traceId`, `service`, `event`, `operation`, and `job`. Do not enable `TRACE` permanently unless the resulting volume and retention have been reviewed.
