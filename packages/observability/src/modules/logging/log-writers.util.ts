import type { Logger } from "@nexload-sdk/logger";

import type { TraceFields } from "../tracing/index";

import { serializeLogError } from "./error-serialization.util";
import { safeLogFields } from "./safe-fields.util";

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

export function writeDebug (
  serviceLogger: Logger,
  fields: Record<string, unknown>,
  message: string
): void {
  try {
    serviceLogger.debug(
      safeLogFields(fields), message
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
