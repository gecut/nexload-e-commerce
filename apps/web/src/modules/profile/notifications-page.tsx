"use client";

import { Alert, Button, Card } from "@heroui/react";
import Link from "next/link";
import { useCallback, useRef, useState } from "react";

import { api, readableApiError } from "@/shared/lib/api.client";
import { formatDate } from "@/shared/lib/format";

import type { NotificationsResult } from "./_profile-types";

import {
  AccountAsyncState,
  AccountEmptyState,
  AccountPageHeader,
  AccountSurface,
  ProfilePagination,
} from "./_account-ui";

type Notification = NotificationsResult["items"][number];

export function NotificationsPage({ initial }: { initial: NotificationsResult }) {
  // `null` while a later page loads; page 1 comes from the server.
  const [result, setResult] = useState<NotificationsResult | null>(initial);
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  // Only the latest request may set the list, so a slow earlier page never replaces a later one.
  const latestRequest = useRef(0);

  const refresh = useCallback(
    async (nextPage = page) => {
      const request = ++latestRequest.current;

      try {
        const next = await api.notifications.list({ page: nextPage, pageSize: 20 });

        if (request !== latestRequest.current) return;
        setResult(next);
        setMessage(null);
      } catch (error) {
        if (request === latestRequest.current) setMessage(readableApiError(error));
      }
    },
    [page]
  );

  async function markRead(notificationId: Notification["id"]) {
    setPending(true);
    try {
      await api.notifications.markRead({ notificationId });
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
      await api.notifications.markAllRead({});
      await refresh();
    } catch (error) {
      setMessage(readableApiError(error));
    } finally {
      setPending(false);
    }
  }

  if (!result) return <AccountAsyncState message={message} />;
  const hasUnread = result.items.some((item) => !item.readAt);

  return (
    <div className="space-y-6">
      <AccountPageHeader
        action={
          hasUnread ? (
            <Button isDisabled={pending} onPress={() => void markAllRead()} variant="secondary">
              خواندن همه
            </Button>
          ) : null
        }
        eyebrow="رویدادهای حساب"
        title="اعلان‌ها"
      />

      {message ? (
        <Alert status="danger">
          <Alert.Content>
            <Alert.Description>{message}</Alert.Description>
          </Alert.Content>
        </Alert>
      ) : null}

      {result.items.length > 0 ? (
        <ul className="grid gap-3">
          {result.items.map((item) => {
            const safeUrl = item.actionUrl?.startsWith("/") ? item.actionUrl : null;

            return (
              <li key={String(item.id)}>
                <AccountSurface className={!item.readAt ? "border-accent/40" : "opacity-75"}>
                  <Card.Header>
                    <Card.Title className="break-words">{item.title}</Card.Title>
                    <Card.Description className="mt-1">
                      {formatDate(item.createdAt)}
                    </Card.Description>
                  </Card.Header>
                  <Card.Content className="pt-0">
                    <p className="break-words text-sm leading-7 text-muted">{item.body}</p>
                  </Card.Content>
                  <Card.Footer className="flex flex-wrap gap-4">
                    {safeUrl ? (
                      <Link className="text-sm font-bold text-accent hover:underline" href={safeUrl}>
                        مشاهده جزئیات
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
        <AccountEmptyState
          description="در حال حاضر رویداد جدیدی برای حساب شما ثبت نشده است."
          title="اعلانی برای نمایش وجود ندارد"
        />
      )}

      <ProfilePagination
        currentPage={page}
        onPageChange={(nextPage) => {
          setResult(null);
          setPage(nextPage);
          void refresh(nextPage);
        }}
        totalPages={result.totalPages}
      />
    </div>
  );
}
