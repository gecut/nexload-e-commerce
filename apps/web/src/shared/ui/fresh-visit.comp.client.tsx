"use client";

import type { ReactNode } from "react";

import { useRouter } from "next/navigation";
import { Fragment } from "react";

/**
 * Starts the state of a page anew at every visit, and for another member at once. Next.js keeps the last pages alive, so
 * without this a page that holds server data in `useState` shows old data at the next visit, or the data of the member
 * before. Back and forward still find the page as the visitor left it.
 */
export function FreshVisit({ children, memberId }: { children: ReactNode; memberId?: number | string }) {
  const { bfcacheId } = useRouter();

  return <Fragment key={`${bfcacheId}:${memberId ?? ""}`}>{children}</Fragment>;
}
