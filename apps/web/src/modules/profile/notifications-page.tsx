"use client";

import { Alert, Button, Card } from "@heroui/react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { api, readableApiError } from "@/shared/lib/api.client";
import { formatDate } from "@/shared/lib/format";

import {
  AccountAsyncState,
  AccountEmptyState,
  AccountPageHeader,
  AccountSurface,
  ProfilePagination,
} from "./_account-ui";

type Result = Awaited<ReturnType<typeof api.notifications.list>>;
type Notification = Result["items"][number];

export function NotificationsPage() {
  const [result, setResult] = useState<Result | null>(null);
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const refresh = useCallback(
    async (nextPage = page) => {
      try {
        setResult(await api.notifications.list({ page: nextPage, pageSize: 20 }));
        setMessage(null);
      } catch (error) {
        setMessage(readableApiError(error));
      }
    },
    [page]
  );

  useEffect(() => {
    let active = true;
    void api.notifications
      .list({ page, pageSize: 20 })
      .then((next) => {
        if (active) setResult(next);
      })
      .catch((error) => {
        if (active) setMessage(readableApiError(error));
      });

    return () => {
      active = false;
    };
  }, [page]);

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
        }}
        totalPages={result.totalPages}
      />
    </div>
  );
}
