"use client";

import {
  useDocumentDrawerContext,
  useDocumentInfo,
  useFormModified,
  useFormSubmitted,
  useRouteCache,
} from "@payloadcms/ui";
import { useEffect, useRef } from "react";

import { isFormUnsaved } from "@/shared/ui/unsaved-form.util";

import { shouldCountAgain } from "./_menu-refresh.util";

/**
 * Shows nothing. Payload saves a message without a new page, so the number beside «پیام‌ها» would stay old. The orders
 * and the reviews have a panel that does this after a deed.
 */
export function InquiryMenuRefresh() {
  const { clearRouteCache } = useRouteCache();
  const { onSave: tellOpener } = useDocumentDrawerContext();
  const { data } = useDocumentInfo();
  const isUnsaved = isFormUnsaved({ isModified: useFormModified(), isSubmitted: useFormSubmitted() });
  const isInDrawer = Boolean(tellOpener);
  const savedStatus: unknown = data?.status;
  const countedStatus = useRef(savedStatus);

  useEffect(() => {
    if (!shouldCountAgain({ countedStatus: countedStatus.current, isInDrawer, isUnsaved, savedStatus })) return;
    countedStatus.current = savedStatus;
    clearRouteCache();
  }, [clearRouteCache, isInDrawer, isUnsaved, savedStatus]);

  return null;
}
