import { configureLogger, type LogLevel } from "@nexload-sdk/logger";

export type CapturedLogRecord = Readonly<Record<string, unknown>>;

export type LogCapture = {
  readonly lines: string[]
  records: () => CapturedLogRecord[]
};

/**
 * Reconfigures the shared root logger to write into memory and returns the
 * captured raw lines. Test-only: it replaces the process-wide destination.
 */
export function captureLogs (
  service: string, level: LogLevel = "info"
): LogCapture {
  const lines: string[] = [];

  configureLogger({
    destination: {
      write: (line: string) => {
        lines.push(line);
      },
    },
    force: true,
    level,
    service,
  });

  return {
    lines,
    records: () => lines.map((line) => JSON.parse(line) as CapturedLogRecord),
  };
}
