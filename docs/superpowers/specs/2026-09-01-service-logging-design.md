# Service Logging Design

## Goal

Provide minimal, structured trace logs and complete, debuggable error logs for every Nexload Commerce runtime while using `@nexload-sdk/logger` and preserving the existing `Web -> API -> CMS -> PostgreSQL` boundaries.

## Scope

The three services are in scope:

- Web: Next.js server runtime, route handlers, CMS transport, and browser error/action boundaries.
- API: Bun HTTP boundary, oRPC procedures, CMS transport, external OTP/Zibal providers, and lifecycle events.
- CMS: Payload commerce operations, operation transport, scheduled commerce jobs, external invalidation/SMS calls, and lifecycle events.

The browser is intentionally limited to sanitized error and trace metadata. Request payloads, cookies, authorization values, OTPs, passwords, phone numbers, payment responses, and raw provider bodies are never logged.

## Shared log contract

All service logs use a child logger with a stable `service` and `component`. A request or operation carries a validated `traceId`; when an upstream trace is absent or invalid, the boundary creates a UUID. API and CMS transport propagate the trace through `x-trace-id`.

Successful boundary completion emits one `TRACE` event only, with:

- `event`, `service`, `component`, `operation`
- `traceId`
- `durationMs`
- safe protocol facts such as HTTP method/path/status or job outcome

Handled 4xx responses emit a `TRACE` completion with `outcome: "error"`. Exceptions, transport failures, and 5xx responses emit one `ERROR` event with the same context plus a normalized `error` object containing error name/type, message, stack, recursively serialized causes, declared code/status when available, and safe operation metadata. Error serialization is explicit because passing a native `Error` directly to the logger does not produce useful JSON fields.

Redaction is allowlist-based for context fields. Unknown request input and external response bodies are excluded by default; identifiers are reduced to non-sensitive IDs or booleans where possible.

## Instrumentation owners

### API

`apps/api/src/lib/logging.ts` owns trace ID extraction/creation, request context, error normalization, and structured event helpers. The Bun fetch boundary records completion and unexpected failures. oRPC middleware records procedure-level completion/failure. The CMS client transport plugin and OTP/Zibal adapters record dependency spans. Startup and graceful shutdown remain lifecycle events.

### CMS

`apps/cms/src/lib/logging.ts` owns the same runtime-neutral policy for Payload. Commerce operation handlers are wrapped at the operation endpoint boundary so every operation receives one trace/error event without editing business logic. Each scheduled task gets a run trace and logs one completion event plus full failures. Existing aggregate queue snapshots remain aggregate-only and move to the Nexload logger.

### Web

`apps/web/src/shared/lib/logging.ts` owns server and browser-safe helpers. The CMS client plugin traces server-side CMS calls. Revalidation failures and thrown Next request errors are captured with safe route metadata through the supported instrumentation hook. Successful health probes remain quiet and keep the SDK route factories unwrapped. The client API transport and `error.tsx` emit sanitized browser events; they never include raw form state or credentials.

## Noise and level policy

- `TRACE`: one completion event per meaningful request, operation, dependency call, or job; no start/end pair and no successful health-probe events.
- `ERROR`: every exception, transport failure, or 5xx boundary, with stack and cause chain.
- `WARN`: degraded but handled states (for example development OTP fallback or rejected callback) without secrets.
- `INFO`/`SUCCESS`: lifecycle milestones only.

The logger's `LOG_LEVEL` remains the runtime control. Operators can enable `TRACE` during an incident without changing code.

## Compatibility and safety

No public API or commerce contract changes. Existing response status, cookies, cache behavior, authorization, retries, and transactions remain unchanged. Logging must not throw or change the outcome of the operation; serialization has bounded depth/length and catches malformed values.

## Verification

Verify with workspace typecheck/lint/build, boundary and adoption scripts, Graphify refresh, static boundary/redaction inspection, and captured production-build output. Per the project constraint, do not create, modify, or run tests or runtime smoke checks. Live PostgreSQL, SMS, and Zibal roundtrips remain environment-dependent and are reported separately.
