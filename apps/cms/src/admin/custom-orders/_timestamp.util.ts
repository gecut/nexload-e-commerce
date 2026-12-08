import { formatJalali } from "@nexload-sdk/persian/date";

/** A stored ISO timestamp as a short Jalali date and time in Tehran, the one format every list of the panel uses. */
export function formatAdminTimestamp(timestamp: string): string {
  return formatJalali(timestamp, { format: "short", time: "short", timeZone: "Asia/Tehran", }) ?? "—";
}
