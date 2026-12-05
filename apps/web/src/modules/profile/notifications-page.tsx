"use client";

import { Button, Card } from "@heroui/react";
import { CheckCircle as CheckIcon } from "@solar-icons/react-perf/category/ui/Linear";
import Link from "next/link";
import { useState } from "react";

import { notificationsPageSize } from "@/shared/config/page-sizes";
import { api, readableApiError } from "@/shared/lib/api.client";
import { formatDate } from "@/shared/lib/format";
import { usePagedList } from "@/shared/lib/use-paged-list";
import { EmptyState } from "@/shared/ui/empty-state";
import { PageHeader } from "@/shared/ui/page-header";
import { Pagination } from "@/shared/ui/pagination";
import { StatusMessage } from "@/shared/ui/status-message";

import type { NotificationsResult } from "./_profile-types";

import { AccountAsyncState, AccountSurface } from "./_account-ui";

type Notification = NotificationsResult["items"][number];

export function NotificationsPage({
  initial,
}: {
  initial: NotificationsResult;
}) {
  // Page 1 comes from the server.
  const { focusRefFor, message, page, refresh, result, setMessage, showPage } = usePagedList(
    initial,
    (nextPage) =>
      api.notifications.list({
        page: nextPage,
        pageSize: notificationsPageSize,
      }),
  );
  const [pending, setPending] = useState(false);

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

  if (!result) {
    return <AccountAsyncState focusRef={focusRefFor("status")} message={message} />;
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
        eyebrow="رویدادهای حساب"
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
            const safeUrl = item.actionUrl?.startsWith("/")
              ? item.actionUrl
              : null;

            return (
              <li key={String(item.id)}>
                <AccountSurface
                  className={!item.readAt ? "border-accent/40" : "opacity-75"}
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
                      {item.body}
                    </p>
                  </Card.Content>
                  <Card.Footer className="flex flex-wrap gap-4">
                    {safeUrl ? (
                      <Link
                        className="type-body text-accent font-semibold hover:underline"
                        href={safeUrl}
                      >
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
        <EmptyState
          icon={<CheckIcon className="size-8" />}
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
