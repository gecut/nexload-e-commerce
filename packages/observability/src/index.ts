import logger, {
  configureLogger, getPayloadLoggerConfig, type LogBindings, type Logger, type LogLevel
} from "@nexload-sdk/logger";

import { type SerializedLogError, serializeLogError } from "./error";
import {
  attachTraceHeader, resolveTraceId, safePath, safeUrlOrigin, TRACE_HEADER, type TraceFields, traceHeaders, type TraceOutcome
} from "./trace";

export type CMSLoggingTransportRequest = {
  readonly init: RequestInit
  readonly operation?: {
    readonly name: string
    readonly path: string
  }
  readonly source: "operation" | "payload"
  readonly url: string
};

export type CMSLoggingTransport = (
  request: CMSLoggingTransportRequest
) => Promise<Response>;

const SENSITIVE_KEY_PATTERN = /(?:authorization|body|callback|cookie|email|input|merchant|metadata|otp|password|payload|phone|providerdata|query|recipient|secret|token|url)/iu;
const SAFE_KEY_SET = new Set([
  "actorKind",
  "attemptId",
  "completed",
  "component",
  "commerceQueueBacklog",
  "delivered",
  "digest",
  "durationMs",
  "event",
  "expired",
  "failed",
  "from",
  "hostname",
  "inactive",
  "job",
  "itemId",
  "method",
  "operation",
  "orderId",
  "origin",
  "outOfStock",
  "outcome",
  "path",
  "paymentId",
  "port",
  "provider",
  "providerReference",
  "quantityReduced",
  "reason",
  "recovered",
  "refundId",
  "revalidateReason",
  "renderSource",
  "routePath",
  "routeType",
  "scanned",
  "sent",
  "service",
  "signal",
  "source",
  "stage",
  "status",
  "tagCount",
  "to",
  "traceId",
  "unpublished",
  "revalidatedCount",
  "scope",
  "healthStatus",
  "notificationDeliveryFailed",
  "notificationDeliveryPending",
  "outboxFailed",
  "outboxPending"
]);
const MAX_NESTED_DEPTH = 3;

type SafeLogPrimitive = boolean | number | string | null;
type SafeLogValue = SafeLogPrimitive | SafeLogValue[] | { [key: string]: SafeLogValue };

function sanitizeValue (
  value: unknown, depth: number
): SafeLogValue | undefined {
  if (depth > MAX_NESTED_DEPTH) return "[TRUNCATED]";
  if (value === null || typeof value === "boolean") return value;
  if (typeof value === "number") return Number.isFinite(value) ? value : undefined;
  if (typeof value === "string") return value.slice(
    0, 512
  );
  if (Array.isArray(value)) {
    return value.slice(
      0, 20
    ).map((item) => sanitizeValue(
      item, depth + 1
    ) ?? "[OMITTED]");
  }
  if (typeof value !== "object") return undefined;
  const output: { [key: string]: SafeLogValue } = {};

  for (const [
    key,
    nested
  ] of Object.entries(value)) {
    if (
      SENSITIVE_KEY_PATTERN.test(key)
      || key === "error"
      || !SAFE_KEY_SET.has(key)
    ) continue;
    const sanitized = sanitizeValue(
      nested, depth + 1
    );

    if (sanitized !== undefined) output[key] = sanitized;
  }

  return output;
}

/**
 * Configures the shared logger for one service. Call it once per runtime, from
 * the service entry point, before the service accepts traffic.
 */
export function configureServiceLogger (service: string): void {
  configureLogger({ service, });
}

function bindService (
  service: string, bindings: LogBindings
): Logger {
  // api and web create loggers at import time, before configureServiceLogger runs, so bind `service`
  // per call: only when the active root does not already emit it. Both SDK children are built once
  // here and cache their pino child per root; getPayloadLoggerConfig is the only public root read.
  const bare = logger.child(bindings);
  const bound = logger.child({ ...bindings, service, });
  const log = (level: LogLevel): Logger["info"] => (objOrMsg, msg) => {
    if (!bare.isLevelEnabled(level)) return;
    (getPayloadLoggerConfig().options.base.service === service ? bare : bound)[level](
      objOrMsg, msg
    );
  };

  return {
    trace: log("trace"), debug: log("debug"), info: log("info"), success: log("success"),
    warn: log("warn"), error: log("error"), fatal: log("fatal"),
    child: (more) => bindService(
      service, { ...bindings, ...more, }
    ),
    isLevelEnabled: (level) => bare.isLevelEnabled(level),
  };
}

export function createServiceLogger (
  service: string, component: string
): Logger {
  return bindService(
    service, { component, }
  );
}

export function safeLogFields (fields: Record<string, unknown>): Record<string, SafeLogValue> {
  const sanitized = sanitizeValue(
    fields, 0
  );

  return sanitized && typeof sanitized === "object" && !Array.isArray(sanitized)
    ? sanitized
    : {};
}

export function writeTrace (
  serviceLogger: Logger,
  fields: TraceFields & Record<string, unknown>,
  message: string
): void {
  try {
    serviceLogger.trace(
      safeLogFields(fields), message
    );
  } catch {
    // Logging must never alter the request outcome.
  }
}

export function writeError (
  serviceLogger: Logger,
  fields: Omit<TraceFields, "outcome"> & Record<string, unknown>,
  error: unknown,
  message: string
): void {
  try {
    serviceLogger.error(
      {
        ...safeLogFields(fields),
        error: serializeLogError(error),
      }, message
    );
  } catch {
    // Logging must never alter the request outcome.
  }
}

export function writeWarn (
  serviceLogger: Logger,
  fields: Record<string, unknown>,
  message: string
): void {
  try {
    serviceLogger.warn(
      safeLogFields(fields), message
    );
  } catch {
    // Logging must never alter the request outcome.
  }
}

export function writeSuccess (
  serviceLogger: Logger,
  fields: Record<string, unknown>,
  message: string
): void {
  try {
    serviceLogger.success(
      safeLogFields(fields), message
    );
  } catch {
    // Logging must never alter the process lifecycle.
  }
}

export function createCMSLoggingPlugin (options: {
  getTraceId?: () => string | undefined
  logger: Logger
  name: string
}): {
  name: string
  wrapTransport: (next: CMSLoggingTransport) => CMSLoggingTransport
} {
  return {
    name: options.name,
    wrapTransport: (next) => async (request) => {
      const requestHeaders = new Headers(request.init.headers);
      const traceId = resolveTraceId(requestHeaders.get(TRACE_HEADER) ?? options.getTraceId?.());
      requestHeaders.set(
        TRACE_HEADER, traceId
      );
      const startedAt = Date.now();
      const operation = request.operation?.name ?? request.source;
      const origin = safeUrlOrigin(request.url);
      const baseFields = {
        component: "cms-transport",
        durationMs: 0,
        event: "cms.request",
        operation,
        ...(origin ? { origin, } : {}),
        service: options.name,
        source: request.source,
        traceId,
      };

      try {
        const response = await next({
          ...request,
          init: {
            ...request.init,
            headers: requestHeaders,
          },
        });
        const responseFields = {
          ...baseFields,
          durationMs: Math.max(
            0, Date.now() - startedAt
          ),
          status: response.status,
        };
        const requestLogger = options.logger.child({ traceId, });

        if (response.status >= 500) {
          const responseError = new Error(`CMS request returned HTTP ${response.status}.`);
          Object.assign(
            responseError, { status: response.status, }
          );
          writeError(
            requestLogger, responseFields, responseError, "CMS request returned an error"
          );
        } else {
          writeTrace(
            requestLogger, {
              ...responseFields,
              outcome: response.ok ? "success" : "error",
            }, "CMS request completed"
          );
        }

        return response;
      } catch (error) {
        writeError(
          options.logger.child({ traceId, }), {
            ...baseFields,
            durationMs: Math.max(
              0, Date.now() - startedAt
            ),
          }, error, "CMS request failed"
        );
        throw error;
      }
    },
  };
}

export type { Logger, SerializedLogError, TraceFields, TraceOutcome };
export {
  attachTraceHeader,
  resolveTraceId,
  safePath,
  safeUrlOrigin,
  serializeLogError,
  TRACE_HEADER,
  traceHeaders
};
