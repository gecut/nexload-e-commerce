import type { RefCallback } from "react";

import { useCallback, useRef, useState } from "react";

import type { PagedListFocusTarget } from "./_paged-list-focus-target.util";

import { createLatestRequest } from "./_latest-request.util";
import { pagedListFocusTarget } from "./_paged-list-focus-target.util";
import { readableApiError } from "./api.adapter.client";
import { isSignedOutError } from "./signed-out-error.util";

export type PagedList<Result> = {
  /**
   * The ref for one focus target, attached only while it is the target. The
   * list unmounts while a page loads, so a page change moves focus to the
   * element that renders for the new page instead of dropping it to the body.
   */
  focusRefFor(target: PagedListFocusTarget): RefCallback<HTMLElement> | undefined
  message: string | null
  /** The session ended: show the way to the sign-in in place of an error. */
  needsSignIn: boolean
  page: number
  /** Re-reads the current page and keeps the list on screen while it loads. */
  refresh(): Promise<void>
  /** `null` while another page loads. */
  result: Result | null
  /** Tells why something else on the page failed, such as marking an item. */
  showError(error: unknown): void
  /** Clears the list and the message, then loads `page`. */
  showPage(page: number): Promise<void>
};

/** A server-rendered first page plus client paging; a slow earlier response never replaces a later one. */
export function usePagedList<Result extends { items: readonly unknown[] }>(
  initial: Result,
  fetchPage: (page: number) => Promise<Result>,
): PagedList<Result> {
  const [result, setResult] = useState<Result | null>(initial);
  const [page, setPage] = useState(1);
  // For a refresh whose request began on an earlier page.
  const openPage = useRef(1);
  const [failure, setFailure] = useState<null | { message: string; needsSignIn: boolean }>(null);
  const message = failure?.message ?? null;
  const [latestRequest] = useState(createLatestRequest);
  // Set by a page change, cleared once the target for the new page takes focus.
  const focusPending = useRef(false);
  const focusOnAttach = useCallback((element: HTMLElement | null) => {
    if (!element || !focusPending.current) return;
    focusPending.current = false;
    element.focus();
  }, []);
  const focusTarget = pagedListFocusTarget({ message, result });

  const showError = (error: unknown) => setFailure({ message: readableApiError(error), needsSignIn: isSignedOutError(error) });

  async function load(nextPage: number) {
    const isLatest = latestRequest.begin();

    try {
      const next = await fetchPage(nextPage);

      if (!isLatest()) return;
      setResult(next);
      setFailure(null);
    } catch (error) {
      if (isLatest()) showError(error);
    }
  }

  async function showPage(nextPage: number) {
    focusPending.current = true;
    setResult(null);
    setFailure(null);
    setPage(nextPage);
    openPage.current = nextPage;
    await load(nextPage);
  }

  return {
    focusRefFor: (target) => (target === focusTarget ? focusOnAttach : undefined),
    message,
    needsSignIn: failure?.needsSignIn ?? false,
    page,
    refresh: () => load(openPage.current),
    result,
    showError,
    showPage,
  };
}
