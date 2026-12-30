"use client";

import { useState } from "react";

import { type Notice, notificationsPageSize } from "@/shared/lib";
import {
  browserApi,
  readableApiError,
  usePagedList,
} from "@/shared/lib/client";

import type { NotificationsResult } from "./profile.types";

import { notificationLink } from "./_notification-link.util";

/** The notifications of the member, page by page, and marking them as read. */
export function useAccountNotifications(initial: NotificationsResult) {
  // Page 1 comes from the server.
  const { focusRefFor, message, page, refresh, result, setMessage, showPage } =
    usePagedList(initial, (nextPage) =>
      browserApi.notifications.list({
        page: nextPage,
        pageSize: notificationsPageSize,
      }),
    );
  const [isPending, setPending] = useState(false);
  const notice: Notice | null = message ? { text: message, tone: "danger" } : null;

  async function mark(request: () => Promise<unknown>) {
    setPending(true);
    try {
      await request();
      await refresh();
    } catch (error) {
      setMessage(readableApiError(error));
    } finally {
      setPending(false);
    }
  }

  return {
    can: { markAllRead: result?.items.some((item) => !item.readAt) ?? false },
    /** The refs for the places that may take the focus after another page was asked for. */
    focusRefFor,
    /** Something is being marked as read. */
    isPending,
    /** Where a notification leads, with the words for the link; null when it leads nowhere. */
    linkOf: notificationLink,
    markAllRead: () => mark(() => browserApi.notifications.markAllRead({})),
    markRead: (notificationId: NotificationsResult["items"][number]["id"]) =>
      mark(() => browserApi.notifications.markRead({ notificationId })),
    notice,
    page,
    /** Null while another page loads, and after it failed. */
    result,
    showPage,
  };
}
