import { type LogEntry, type LogLevel } from "@nexload-sdk/logger";
import { captureLogs as captureSharedLogs } from "@nexload-sdk/logger/testing";

export type CapturedLogRecord = LogEntry;

export type LogCapture = {
  /** Each record as the text that a log reader gets, for a test that looks for a leaked value. */
  readonly lines: string[]
  records: () => CapturedLogRecord[]
  /** Puts back the configuration from before. The next capture does it, too. */
  restore: () => void
};

let restorePrevious: (() => void) | undefined;

/** Captures the lines of the shared logger for one service, until `restore()` or the next capture. Test-only. */
export function captureLogs (
  service: string, level: LogLevel = "info"
): LogCapture {
  restorePrevious?.();

  const { entries, restore, } = captureSharedLogs({ level, service, });

  restorePrevious = restore;

  return {
    get lines () {
      return entries.map((entry) => JSON.stringify(entry));
    },
    records: () => entries,
    restore,
  };
}
