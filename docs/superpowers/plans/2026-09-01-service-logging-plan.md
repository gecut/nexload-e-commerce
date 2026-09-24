# Service Logging Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task with review checkpoints.

**Goal:** Add minimal structured trace logging and comprehensive safe error logging to Web, API, and CMS using `@nexload-sdk/logger`.

**Architecture:** A small shared policy package provides trace ID handling, safe context filtering, and error serialization. Each runtime adds a local adapter at its own request/transport/job boundaries, using `logger.child()` and preserving the existing Web → API → CMS flow. No business operation semantics or public contracts change.

**Tech Stack:** TypeScript, `@nexload-sdk/logger` 4.1.0, Bun, Next.js 16, Payload 3.86, `@nexload-sdk/payload-operations`, pnpm/Turborepo.

---

### Task 1: Add the shared observability policy

**Files:**

- Create: `packages/observability/package.json`
- Create: `packages/observability/tsconfig.json`
- Create: `packages/observability/src/index.ts`
- Create: `packages/observability/src/error.ts`
- Create: `packages/observability/src/trace.ts`
- Modify: `pnpm-lock.yaml`

- [x] **Step 1: Define the package boundary and scripts**

Create a private workspace package that depends only on `@nexload-sdk/logger` and exposes the policy through its root entrypoint. Keep the package runtime-neutral so it can be bundled in Bun, Node, Next server, and browser code.

- [x] **Step 2: Implement bounded error serialization**

Implement `serializeLogError(error: unknown): SerializedLogError` with a maximum cause depth of 5 and string lengths capped at 4,000 characters. Include `name`, `message`, `stack`, `cause`, and optional safe `code`/`status`; never copy arbitrary enumerable properties or request data.

- [x] **Step 3: Implement trace ID and context helpers**

Implement `resolveTraceId(raw: string | null | undefined): string` that accepts only a bounded header-safe token and otherwise returns `crypto.randomUUID()` when available, plus `traceHeaders(traceId)` and typed event context helpers. Do not trust or log arbitrary inbound header values.

- [x] **Step 4: Verify the package boundary**

Run `pnpm --filter @repo/observability check-types`, `pnpm --filter @repo/observability lint`, and `pnpm --filter @repo/observability build`; confirm the package has no Payload, Next, or Node-only imports.

### Task 2: Instrument API request, procedure, and provider boundaries

**Files:**

- Create: `apps/api/src/lib/logging.ts`
- Modify: `apps/api/src/index.ts`
- Modify: `apps/api/src/rpc.ts`
- Modify: `apps/api/src/lib/cms.ts`
- Modify: `apps/api/src/modules/auth/otp-delivery.ts`
- Modify: `apps/api/src/modules/payments/providers/zibal.ts`
- Modify: `apps/api/package.json`

- [x] **Step 1: Add API logger adapter**

Create a child logger with `service: "api"`, a request trace context, safe route metadata, and `logTrace`/`logError` wrappers that cannot throw while serializing errors.

- [x] **Step 2: Wrap the Bun fetch boundary**

Resolve `x-trace-id`, run the request inside the context, preserve existing responses, attach the same trace ID to responses, and emit one completion trace. Catch unexpected failures only to log normalized error context before rethrowing or returning the existing failure response.

- [x] **Step 3: Add procedure-level instrumentation**

Use the public oRPC middleware/error hook available in the installed version to log procedure name, status, duration, and trace ID. Do not log parsed inputs or output bodies. Preserve declared error responses.

- [x] **Step 4: Instrument CMS/OTP/Zibal transports**

Add a `CMSClientPlugin` around the API CMS transport and explicit try/catch logging around OTP and Zibal requests. Log URL origin/operation and HTTP status only; log full normalized error details on failure without authorization, phone, merchant, callback, or provider response bodies.

- [x] **Step 5: Verify API**

Run `pnpm --filter api check-types`, `pnpm --filter api lint`, and `pnpm --filter api build`. Statically inspect trace propagation and sanitization; do not run a local request smoke because tests and smoke checks are explicitly prohibited for this task.

### Task 3: Instrument CMS operations and jobs

**Files:**

- Create: `apps/cms/src/lib/logging.ts`
- Create: `apps/cms/src/lib/operation-logging.ts`
- Create: `apps/cms/src/lib/job-logging.ts`
- Modify: `apps/cms/src/payload.config.ts`
- Modify: `apps/cms/src/modules/operations.ts`
- Modify: `apps/cms/src/jobs/order-expiry.task.ts`
- Modify: `apps/cms/src/jobs/outbox-delivery.task.ts`
- Modify: `apps/cms/src/jobs/notification-projector.task.ts`
- Modify: `apps/cms/src/jobs/sms-delivery.task.ts`
- Modify: `apps/cms/src/jobs/commerce-queue-backlog.ts`
- Modify: `apps/cms/src/jobs/sms-delivery.ts`
- Modify: `apps/cms/package.json`

- [x] **Step 1: Add CMS logger adapter**

Create a child logger with `service: "cms"`, extract the inbound trace header from `req.headers`, and expose safe operation/job event helpers.

- [x] **Step 2: Wrap all commerce operation handlers**

Recursively wrap the existing `cmsOperationHandlers` tree while preserving its inferred `CMSOperationHandlers<typeof cmsOperations>` type. Log operation path, trace ID, duration, and success/failure; never log `input` or returned documents.

- [x] **Step 3: Propagate trace headers from operation requests**

Ensure API and Web clients send `x-trace-id` and CMS responses echo it where the Payload endpoint permits. Do not alter customer assertion or authorization headers.

- [x] **Step 4: Instrument scheduled task lifecycle**

Give each task run a UUID trace and emit one aggregate completion trace with scanned/sent/delivered/failed counts. Replace direct `req.payload.logger` calls with `@nexload-sdk/logger`; preserve the existing aggregate-only queue snapshot and retry behavior. Every caught failure logs normalized error context with job/item IDs only.

- [x] **Step 5: Instrument external CMS job calls**

Wrap web invalidation and SMS provider calls with trace/error events and status/duration. Keep provider response bodies, authorization values, phone numbers, and raw error text out of logs.

- [x] **Step 6: Verify CMS**

Run `pnpm --filter cms check-types`, `pnpm --filter cms lint`, and `pnpm --filter cms build`; inspect generated declarations and confirm no operation input is serialized.

### Task 4: Instrument Web server and browser boundaries

**Files:**

- Create: `apps/web/src/shared/lib/logging.ts`
- Create: `apps/web/src/instrumentation.ts`
- Modify: `apps/web/src/shared/lib/cms.server.ts`
- Modify: `apps/web/src/shared/lib/api.client.ts`
- Modify: `apps/web/src/app/api/revalidate/route.ts`
- Modify: `apps/web/src/app/error.tsx`
- Modify: `apps/web/package.json`

- [x] **Step 1: Add Web logging adapter**

Expose server-safe and browser-safe child loggers with strict allowlisted metadata. Browser helpers must omit stacks and all user input unless it is a bounded framework digest.

- [x] **Step 2: Add CMS transport trace plugin**

Wrap server CMS transport calls and emit one trace or normalized error event per operation. Use operation metadata supplied by `CMSClientTransportRequest`; do not log cached data or response bodies.

- [x] **Step 3: Add Next request-error instrumentation**

Use the installed Next.js `instrumentation.ts` `onRequestError` hook to capture server render/request errors with route and framework digest, preserving Next's default error handling.

- [x] **Step 4: Instrument revalidation and browser API/error boundaries**

Log only safe route/status metadata for revalidation failures. Add a trace-aware browser fetch wrapper and error-boundary logging with no form state, cookies, or response bodies.

- [x] **Step 5: Verify Web**

Run `pnpm --filter web check-types`, `pnpm --filter web lint`, and `pnpm --filter web build`; inspect captured build-time CMS failure output and browser-safe code paths for the normalized error shape and absence of sensitive fields. Do not run a runtime smoke because tests and smoke checks are explicitly prohibited for this task.

### Task 5: Cross-service verification and graph refresh

**Files:**

- Modify: `apps/*/.env.example` only if the logger control variables need documenting
- Modify: `docs/operations/HEALTH-AND-INVALIDATION.md` with the logging/redaction runbook

- [x] **Step 1: Add operator documentation**

Document `LOG_LEVEL=TRACE`, stable event fields, trace propagation, redaction guarantees, and the difference between handled warnings and full errors.

- [x] **Step 2: Run workspace gates**

Run `pnpm lint`, `pnpm check-types`, `pnpm build:ci`, `pnpm check-workspace-boundaries`, `pnpm check-nexload-adoption`, `pnpm check-payload-schema-coverage`, `pnpm check-cycles`, and `pnpm check-unused`.

- [x] **Step 3: Refresh Graphify**

Run `graphify update .` followed by `pnpm graphify:check` and inspect the changed graph output for parser warnings.

- [x] **Step 4: Audit log coverage and secrets**

Search for direct `console.*`, native `Error` objects passed to logger methods, sensitive field names in logging calls, and every service boundary listed in the design. Run `pnpm secrets:scan` when available and report unavailable tools honestly.

---
