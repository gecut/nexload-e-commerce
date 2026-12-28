"use client";

import { Button, Card } from "@heroui/react";
import { CheckCircle } from "@solar-icons/react-perf/category/ui/Linear";
import Link from "next/link";
import { useState } from "react";

import { formatDate, notificationsPageSize } from "@/shared/lib";
import {
  browserApi,
  readableApiError,
  usePagedList,
} from "@/shared/lib/client";
import {
  CodeText,
  EmptyState,
  PageHeader,
  Pagination,
  StatusMessage,
} from "@/shared/ui";

import type { NotificationsResult } from "./profile.types";

import { notificationLink } from "./_notification-link.util";
import { AccountAsyncState } from "./async-state.comp";
import { AccountSurface } from "./surface.comp";

type Notification = NotificationsResult["items"][number];

/** An order number inside a sentence, such as `KBX-00001018`: the prefix is the shop's own, the digits Latin or Persian. */
const orderNumber = /(\S+-[\d۰-۹]+)/u;

/** The words of a notification, with each order number in one piece: a line never breaks at its hyphen. */
function NotificationText({ text }: { text: string }) {
  // Splitting by a group puts each number at an odd place.
  return text
    .split(orderNumber)
    .map((part, index) =>
      index % 2 === 1 ? <CodeText key={index}>{part}</CodeText> : part,
    );
}

export function NotificationsPage({
  initial,
}: {
  initial: NotificationsResult;
}) {
  // Page 1 comes from the server.
  const { focusRefFor, message, page, refresh, result, setMessage, showPage } =
    usePagedList(initial, (nextPage) =>
      browserApi.notifications.list({
        page: nextPage,
        pageSize: notificationsPageSize,
      }),
    );
  const [pending, setPending] = useState(false);

  async function markRead(notificationId: Notification["id"]) {
    setPending(true);
    try {
      await browserApi.notifications.markRead({ notificationId });
      await refresh();
    } catch (error) {
      setMessage(readableApiError(error));
    } finally {
      setPending(false);
    }
  }

  async function markAllRead() {
    setPending(true);
    try {
      await browserApi.notifications.markAllRead({});
      await refresh();
    } catch (error) {
      setMessage(readableApiError(error));
    } finally {
      setPending(false);
    }
  }

  if (!result) {
    return (
      <AccountAsyncState focusRef={focusRefFor("status")} message={message} />
    );
  }
  const hasUnread = result.items.some((item) => !item.readAt);

  return (
    <div className="space-y-6">
      <PageHeader
        className="pb-2"
        actions={
          hasUnread ? (
            <Button
              isDisabled={pending}
              onPress={() => void markAllRead()}
              variant="secondary"
            >
              خواندن همه
            </Button>
          ) : null
        }
        title="اعلان‌ها"
        titleRef={focusRefFor("heading")}
      />

      {message ? <StatusMessage tone="danger">{message}</StatusMessage> : null}

      {result.items.length > 0 ? (
        <ul
          aria-label="فهرست اعلان‌ها"
          className="grid gap-3"
          ref={focusRefFor("list")}
          tabIndex={-1}
        >
          {result.items.map((item) => {
            const link = notificationLink(item);

            return (
              <li key={String(item.id)}>
                <AccountSurface
                  className={!item.readAt ? "bg-accent/10" : "opacity-75"}
                >
                  <Card.Header>
                    <Card.Title className="break-words">
                      {item.title}
                    </Card.Title>
                    <Card.Description className="mt-1">
                      {formatDate(item.createdAt)}
                    </Card.Description>
                  </Card.Header>
                  <Card.Content className="pt-0">
                    <p className="type-body text-muted break-words">
                      <NotificationText text={item.body} />
                    </p>
                  </Card.Content>
                  <Card.Footer className="flex flex-wrap gap-4">
                    {link ? (
                      <Link
                        className="type-body text-accent min-h-control-sm inline-flex items-center font-semibold hover:underline"
                        href={link.href}
                      >
                        {link.label}
                      </Link>
                    ) : null}
                    {!item.readAt ? (
                      <Button
                        isDisabled={pending}
                        onPress={() => void markRead(item.id)}
                        size="sm"
                        variant="ghost"
                      >
                        علامت‌گذاری به عنوان خوانده‌شده
                      </Button>
                    ) : null}
                  </Card.Footer>
                </AccountSurface>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState
          icon={<CheckCircle className="size-8" />}
          description="در حال حاضر رویداد جدیدی برای حساب شما ثبت نشده است."
          title="اعلانی برای نمایش وجود ندارد"
        />
      )}

      <Pagination
        className="mt-8"
        currentPage={page}
        onPageChange={(nextPage) => void showPage(nextPage)}
        totalPages={result.totalPages}
      />
    </div>
  );
}
