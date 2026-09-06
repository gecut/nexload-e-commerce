# Health and invalidation

All services expose dependency-free liveness and strict readiness. Diagnostics require a bearer token and fail closed when the token is missing.

CMS invalidation events are semantic and contain no Next.js cache tags. Web validates the timestamp, nonce, HMAC signature, and complete event body before mutating cache. The initial one-replica model keeps replay state in process memory.

## Service logging

Web, API, and CMS use `@nexload-sdk/logger` through the shared `@repo/observability` policy. Production output is structured JSON. Each log carries stable `service`, `component`, and `event` fields.

- Normal traffic is quiet at the default level. Set `LOG_LEVEL=TRACE` temporarily during an incident to emit one completion event for each meaningful HTTP request, operation, provider call, or scheduled job.
- `x-trace-id` is validated or replaced with a UUID, returned by API/CMS HTTP boundaries, and propagated across Browser -> API -> CMS and CMS -> Web invalidation calls.
- Handled 4xx responses remain low-noise `TRACE` events with `outcome: "error"`. Exceptions, transport failures, and 5xx responses emit `ERROR` events with bounded `name`, `message`, `stack`, `cause`, `code`, and `status` data plus safe operation metadata.
- Authorization, cookies, OTPs, passwords, phone numbers, email addresses, request bodies, operation input/output, provider payloads, callback values, merchant values, and URL queries are never accepted as context fields. Error text also receives bounded defensive redaction.
- Successful health probes are intentionally not traced. Failed Bun API probes are logged at the HTTP boundary; thrown Next/Payload request failures are captured by the Next instrumentation or Payload boundary.

Useful incident filters are `traceId`, `service`, `event`, `operation`, and `job`. Do not enable `TRACE` permanently unless the resulting volume and retention have been reviewed.
