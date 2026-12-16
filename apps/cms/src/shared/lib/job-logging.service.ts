import type { PayloadRequest } from "payload";

import {
  resolveTraceId,
  TRACE_HEADER,
} from "@repo/observability";

import {
  withCmsTrace,
  writeCmsError,
  writeCmsTrace,
} from "./logging.service";

const SUMMARY_KEYS = new Set([
  "delivered",
  "expired",
  "failed",
  "recovered",
  "removed",
  "scanned",
  "sent",
  "synced",
]);

function jobSummary (result: unknown): Record<string, number> {
  if (!result || typeof result !== "object") return {};
  const output = (result as { output?: unknown }).output;

  if (!output || typeof output !== "object" || Array.isArray(output)) return {};

  const summary: Record<string, number> = {};

  for (const [key, value] of Object.entries(output)) {
    if (!SUMMARY_KEYS.has(key) || typeof value !== "number" || !Number.isFinite(value)) {
      continue;
    }
    summary[key] = value;
  }

  return summary;
}

export function jobTraceId (req: PayloadRequest): string {
  return resolveTraceId(req.headers.get(TRACE_HEADER));
}

export async function withCmsJob<T> (
  req: PayloadRequest,
  job: string,
  handler: () => Promise<T>,
): Promise<T> {
  return withCmsTrace(jobTraceId(req), async () => {
    const startedAt = Date.now();

    try {
      const result = await handler();
      writeCmsTrace(
        {
          component: "job",
          durationMs: Math.max(0, Date.now() - startedAt),
          event: "cms.job",
          job,
          ...jobSummary(result),
        },
        "CMS job completed",
      );

      return result;
    } catch (error) {
      writeCmsError(
        {
          component: "job",
          durationMs: Math.max(0, Date.now() - startedAt),
          event: "cms.job",
          job,
        },
        error,
        "CMS job failed",
      );
      throw error;
    }
  });
}

export function logCmsJobItemError (
  job: string,
  itemId: number | string,
  error: unknown,
  message: string,
): void {
  writeCmsError(
    {
      component: "job-item",
      durationMs: 0,
      event: "cms.job.item",
      itemId: String(itemId).slice(0, 128),
      job,
    },
    error,
    message,
  );
}
