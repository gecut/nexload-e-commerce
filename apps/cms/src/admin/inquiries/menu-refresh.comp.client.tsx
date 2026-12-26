"use client";

import { useDocumentDrawerContext, useDocumentInfo, useFormModified, useRouteCache } from "@payloadcms/ui";
import { useEffect, useRef } from "react";

import { shouldCountAgain } from "./_menu-refresh.util";

/**
 * Shows nothing. Payload saves a message without a new page, so the number beside «پیام‌ها» would stay old. The orders
 * and the reviews have a panel that does this after a deed.
 */
export function InquiryMenuRefresh() {
  const { clearRouteCache } = useRouteCache();
  const { onSave: tellOpener } = useDocumentDrawerContext();
  const { data } = useDocumentInfo();
  const isModified = useFormModified();
  const isInDrawer = Boolean(tellOpener);
  const savedStatus: unknown = data?.status;
  const countedStatus = useRef(savedStatus);

  useEffect(() => {
    const mustCount = shouldCountAgain({ countedStatus: countedStatus.current, isInDrawer, isModified, savedStatus });

    // The status changes only after a save, while the form is still closed. A refresh that may not run now never runs
    // later: the text of that moment would be lost.
    countedStatus.current = savedStatus;
    if (mustCount) clearRouteCache();
  }, [clearRouteCache, isInDrawer, isModified, savedStatus]);

  return null;
}
