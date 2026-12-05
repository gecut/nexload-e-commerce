import { useState } from "react";

import { readableApiError } from "./api.client";
import { createLatestRequest } from "./latest-request";

export type PagedList<Result> = {
  message: string | null
  page: number
  /** Re-reads the current page and keeps the list on screen while it loads. */
  refresh(): Promise<void>
  /** `null` while another page loads. */
  result: Result | null
  setMessage(message: string | null): void
  /** Clears the list, then loads `page`. */
  showPage(page: number): Promise<void>
};

/** A server-rendered first page plus client paging; a slow earlier response never replaces a later one. */
export function usePagedList<Result>(initial: Result, fetchPage: (page: number) => Promise<Result>): PagedList<Result> {
  const [result, setResult] = useState<Result | null>(initial);
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState<string | null>(null);
  const [latestRequest] = useState(createLatestRequest);

  async function load(nextPage: number) {
    const isLatest = latestRequest.begin();

    try {
      const next = await fetchPage(nextPage);

      if (!isLatest()) return;
      setResult(next);
      setMessage(null);
    } catch (error) {
      if (isLatest()) setMessage(readableApiError(error));
    }
  }

  async function showPage(nextPage: number) {
    setResult(null);
    setPage(nextPage);
    await load(nextPage);
  }

  return { message, page, refresh: () => load(page), result, setMessage, showPage };
}
