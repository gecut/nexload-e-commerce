import type { Logger } from "@nexload-sdk/logger";

import type { TraceFields } from "../tracing/index";

import { serializeLogError } from "./error-serialization.util";
import { safeLogFields } from "./safe-fields.util";

// A log call of the SDK never throws, so none of these writers can change the outcome of a request.

export function writeTrace (
  serviceLogger: Logger,
  fields: TraceFields & Record<string, unknown>,
  message: string
): void {
  serviceLogger.trace(
    safeLogFields(fields), message
  );
}

export function writeError (
  serviceLogger: Logger,
  fields: Omit<TraceFields, "outcome"> & Record<string, unknown>,
  error: unknown,
  message: string
): void {
  serviceLogger.error(
    {
      ...safeLogFields(fields),
      error: serializeLogError(error),
    }, message
  );
}

export function writeDebug (
  serviceLogger: Logger,
  fields: Record<string, unknown>,
  message: string
): void {
  serviceLogger.debug(
    safeLogFields(fields), message
  );
}

export function writeWarn (
  serviceLogger: Logger,
  fields: Record<string, unknown>,
  message: string
): void {
  serviceLogger.warn(
    safeLogFields(fields), message
  );
}

export function writeSuccess (
  serviceLogger: Logger,
  fields: Record<string, unknown>,
  message: string
): void {
  serviceLogger.success(
    safeLogFields(fields), message
  );
}
