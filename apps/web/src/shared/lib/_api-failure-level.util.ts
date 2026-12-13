/**
 * Log level for a failed browser API call. Status 0 means no response reached the page (offline,
 * a blocker, CORS): the caller shows its fallback message, so it is handled. A 5xx is unexpected.
 */
export function browserApiFailureLevel (status: number): "error" | "warn" {
  return status === 0 ? "warn" : "error";
}
