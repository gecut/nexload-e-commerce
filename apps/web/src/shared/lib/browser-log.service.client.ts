import type { logBrowserError as writeError, logBrowserFailure as writeFailure } from "./logging.service.client";

/**
 * The logger of the browser, loaded with the first failure: a page that works never downloads it. A failure to load it is
 * dropped, because logging must never change what the visitor sees.
 */
function withLogger(write: (log: typeof import("./logging.service.client")) => void): void {
  import("./logging.service.client").then(write).catch(() => {});
}

/** `logBrowserError` of `logging.service.client.ts`, loaded on demand. */
export function logBrowserError(...line: Parameters<typeof writeError>): void {
  withLogger((log) => log.logBrowserError(...line));
}

/** `logBrowserFailure` of `logging.service.client.ts`, loaded on demand. */
export function logBrowserFailure(...line: Parameters<typeof writeFailure>): void {
  withLogger((log) => log.logBrowserFailure(...line));
}
