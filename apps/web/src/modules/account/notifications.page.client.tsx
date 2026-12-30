"use client";

import { Button, Card } from "@heroui/react";
import { CheckCircle } from "@solar-icons/react-perf/category/ui/Linear";
import Link from "next/link";

import { formatDate } from "@/shared/lib";
import {
  CodeText,
  EmptyState,
  LinkButton,
  PageHeader,
  Pagination,
  StatusMessage,
  useReturnedFocus,
} from "@/shared/ui";

import type { NotificationsResult } from "./profile.types";

import { AccountAsyncState } from "./async-state.comp";
import { useAccountNotifications } from "./notifications.feature.client";
import { AccountSurface } from "./surface.comp";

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

type NotificationItemProps = {
  /** Something is being marked as read, here or elsewhere in the list. */
  isPending: boolean;
  item: NotificationsResult["items"][number];
  link: ReturnType<ReturnType<typeof useAccountNotifications>["linkOf"]>;
  onRead: () => void;
};

/** One notification. After it was read its button is gone, and the focus stays here, so the next Tab goes on in the list. */
function NotificationItem({ isPending, item, link, onRead }: NotificationItemProps) {
  const place = useReturnedFocus<HTMLLIElement>(isPending);

  return (
    <li className="outline-none" ref={place} tabIndex={-1}>
      <AccountSurface className={!item.readAt ? "bg-accent/10" : "opacity-75"}>
        <Card.Header>
          <Card.Title className="break-words">{item.title}</Card.Title>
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
            <Button isPending={isPending} onPress={onRead} size="sm" variant="ghost">
              علامت‌گذاری به عنوان خوانده‌شده
            </Button>
          ) : null}
        </Card.Footer>
      </AccountSurface>
    </li>
  );
}

export function NotificationsPage({
  initial,
}: {
  initial: NotificationsResult;
}) {
  const { can, focusRefFor, isPending, linkOf, markAllRead, markRead, needsSignIn, notice, page, result, showPage } = useAccountNotifications(initial);

  // After all were read, the button for it is gone.
  const notifications = useReturnedFocus<HTMLDivElement>(isPending);

  if (!result) {
    return (
      <AccountAsyncState focusRef={focusRefFor("status")} message={notice?.text ?? null} needsSignIn={needsSignIn} />
    );
  }

  return (
    <div className="space-y-6 outline-none" ref={notifications} tabIndex={-1}>
      <PageHeader
        className="pb-2"
        actions={
          can.markAllRead ? (
            <Button
              isPending={isPending}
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

      {notice ? <StatusMessage tone={notice.tone}>{notice.text}</StatusMessage> : null}
      {needsSignIn ? <LinkButton href="/auth">ورود یا ثبت‌نام</LinkButton> : null}

      {result.items.length > 0 ? (
        <ul
          aria-label="فهرست اعلان‌ها"
          className="grid gap-3"
          ref={focusRefFor("list")}
          tabIndex={-1}
        >
          {result.items.map((item) => (
            <NotificationItem
              key={String(item.id)}
              isPending={isPending}
              item={item}
              link={linkOf(item)}
              onRead={() => void markRead(item.id)}
            />
          ))}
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
