import type { ReactNode } from "react";

import {
  returnReasonLabels,
  type ReturnStatus,
  returnStatusLabels,
} from "@repo/contracts/return-labels";
import { match } from "ts-pattern";

import { AccountStatusChip, AccountSurface } from "@/modules/account";
import { formatDate, formatNumber } from "@/shared/lib";
import { CdnImage } from "@/shared/ui";

import type { OrderReturn } from "./_api.types";

function statusTone(status: ReturnStatus) {
  return match(status)
    .with("pending", () => "warning" as const)
    .with("approved", () => "success" as const)
    .with("rejected", () => "danger" as const)
    .with("closed", () => "default" as const)
    .exhaustive();
}

type NoteProps = { children: ReactNode; isAnswer?: boolean; title: string };

/** One text of the request. What the shop wrote stands on white, apart from the customer's own words. */
function Note({ children, isAnswer = false, title }: NoteProps) {
  return (
    <div
      className={
        isAnswer ? "bg-surface rounded-control grid gap-1 p-4" : "grid gap-1"
      }
    >
      <dt className="type-caption text-muted">{title}</dt>
      <dd className="type-body break-words whitespace-pre-line">{children}</dd>
    </div>
  );
}

export type ReturnRequestProps = {
  /** The API address the photos are read from. The browser sends the session cookie with an image. */
  apiUrl: string;
  request: OrderReturn;
};

/** One return request as the customer follows it: its status, their words and photos, the reply and the outcome. */
export function ReturnRequest({ apiUrl, request }: ReturnRequestProps) {
  const { item } = request;

  return (
    <AccountSurface className="gap-4 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="grid min-w-0 gap-1">
          <h3 className="font-semibold break-words">{item.title}</h3>
          <p className="type-caption text-muted break-words">
            {item.variantTitle ? `${item.variantTitle}، ` : ""}
            {formatNumber(request.quantity)} عدد
          </p>
        </div>
        <span className="shrink-0">
          <AccountStatusChip status={statusTone(request.status)}>
            {returnStatusLabels[request.status]}
          </AccountStatusChip>
        </span>
      </div>
      <dl className="grid gap-4">
        {request.outcome ? (
          <Note isAnswer title="نتیجه">
            {request.outcome}
          </Note>
        ) : null}
        {request.staffReply ? (
          <Note isAnswer title="پاسخ فروشگاه">
            {request.staffReply}
          </Note>
        ) : null}
        <Note
          title={`درخواست شما در ${formatDate(request.createdAt)}، ${returnReasonLabels[request.reason]}`}
        >
          {request.description}
        </Note>
      </dl>
      {request.photoIds.length > 0 ? (
        <ul aria-label="عکس‌های درخواست" className="flex flex-wrap gap-3">
          {request.photoIds.map((photoId, index) => {
            const url = `${apiUrl}/returns/photos/${photoId}`;

            return (
              <li key={String(photoId)}>
                <a
                  aria-label={`عکس ${formatNumber(index + 1)}، در صفحه تازه باز می‌شود`}
                  className="rounded-control relative block size-20 overflow-hidden"
                  href={url}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  <CdnImage
                    alt=""
                    className="object-cover"
                    fill
                    sizes="5rem"
                    src={url}
                  />
                </a>
              </li>
            );
          })}
        </ul>
      ) : null}
    </AccountSurface>
  );
}
