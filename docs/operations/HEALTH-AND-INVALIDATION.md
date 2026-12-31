# Health and invalidation

## Health endpoints

All services use `@nexload-sdk/healthcheck` 6. Each service builds one manager with `createHealthManager({ service, runtime, defaults, profiles, checks })` and exposes dependency-free liveness, strict readiness and protected diagnostics.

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

In `docker-compose.prod.yml` CMS, API and Web have a health check every 30 seconds, and every second while they start (`start_interval`, Docker Engine 25 or newer). A new container therefore takes visitors about a second after it can answer. The warm-up of the storefront is not part of the health: a web that waits for the CMS is healthy and shows its stored pages.

Prometheus and OpenTelemetry export is not built ([roadmap](../ROADMAP.md)).

## Cache invalidation

How a message travels. Which change sends which tag, which page carries it and how to add one stands in [STOREFRONT-PERFORMANCE.md](../architecture/STOREFRONT-PERFORMANCE.md).

1. Collection and global hooks of the single revalidator (`apps/cms/src/modules/integration/revalidation.adapter.ts`, `@nexload-sdk/payload-revalidate`) compute tags with the rules in `apps/cms/src/modules/integration/cache-tags.util.ts`. Drafts and inactive documents send nothing. Seed and bulk writes pass `context: { skipRevalidate: true }`, and so does the stored SMS credit. The jobs for sales and best sellers and the stock change of an order write past the hooks and call `revalidator.enqueue(req, { tags })` themselves.
2. The revalidator collects the tags of a transaction and sends them once it commits; a rollback discards them.
3. The CMS sends one signed `POST` to `${WEB_URL}/api/revalidate`, with HMAC-SHA256 and `WEB_REVALIDATION_SECRET`. It tries again for up to 60 seconds, in the background: a save never waits for the web. The process that ends waits for the messages that are left ("Shutdown" below).
4. `apps/web/src/modules/content/revalidate.endpoint.server.ts` checks method, content type, size, signature and the 60-second window, then calls `revalidateTag(tag, "max")` for each tag. A cleared page is still sent once in its old version, which is what survives an outage of the CMS. A product that was withdrawn or deleted also comes in `expire`: its page is not sent again, not even once.
5. The storefront asks for the changed pages itself about a second later, so the next customer sees the new version.

Accepted risks:

- **Delivery is not durable.** A message that is lost, because the CMS crashes between commit and send or the web is away for longer than a minute, leaves the page old until its profile renews it: 5 minutes for everything with a price, 1 hour for texts, and then one more visit. Cart and checkout always use the current price and stock.
- **Cleared tags live in the memory of the web.** After a restart the warm-up clears everything once, as soon as the CMS answers.
- The receiver keeps no list of used messages. A replay inside the 60 seconds only clears the same tags again.

### A changed price or text does not appear

1. **Open the page again without the browser's memory.** A tab may show what it loaded ahead for up to 5 minutes.
2. **Is the change public and valid now?** A draft and an inactive variant send nothing. During a sale the lower of the sale price and the tier price counts ([CURRENCY-AND-PRICING.md](../architecture/CURRENCY-AND-PRICING.md)).
3. **Log of the CMS** at the time of the save:
   - `revalidate.request.sent`: the message arrived somewhere. Go on.
   - `revalidate.request.retried` or `revalidate.request.failed`: `WEB_URL` is wrong or the web was away.
   - nothing: the change sends no tag. Compare it with the [table](../architecture/STOREFRONT-PERFORMANCE.md#tags).
4. **Log of the web** at the same time:
   - `revalidate.request.handled`: it cleared the page. `web.changed_pages.failed` names pages that it could not renew.
   - `revalidate.request.rejected`: the two values of `WEB_REVALIDATION_SECRET` differ.
   - nothing, although the CMS sent: another service answers at `WEB_URL`, usually a container of the same name on a shared network ([V2-RELEASE.md](./V2-RELEASE.md#when-a-step-does-not-go-as-written)).
5. **Ask the web itself**, past the CDN: `curl -s -o /dev/null -D - http://web:3000/shop/<slug>`. `x-nextjs-cache: HIT` is a fresh page, `STALE` an old one that is being renewed now. When the web is right and the visitor is not, a rule of the CDN keeps HTML ([MIZBANCLOUD-CACHE.md](./MIZBANCLOUD-CACHE.md)).

To clear by hand, save the document again; a restart of the web clears everything.

## Shutdown

On `SIGTERM` or `SIGINT` the CMS (`apps/cms/src/modules/health/shutdown.service.ts`, registered in `src/instrumentation.ts`) serves for 5 more seconds, so that the load balancer stops sending requests, waits up to 5 seconds each for the after-commit callbacks and for the messages to the web, closes the database and ends. It needs `NEXT_MANUAL_SIG_HANDLE=1`, which the image and `pnpm start` set: without it Next.js ends the process at once. The log lines have the event `cms.lifecycle`. The API stops its workers side by side in the same way. `stop_grace_period` in `docker-compose.prod.yml` is 30 seconds; keep it above 20.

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
