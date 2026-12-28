"use client";

import type { StaffReceiver } from "@repo/contracts/cms";
import type { ReactNode } from "react";

import type { StatusTone } from "@/shared/lib/status-tones.constants";

import { formatStaffDateTime, formatStaffMobile } from "@/shared/lib/staff-format.util";

import { usePanelBlocked } from "./panel-blocked.provider";
import { SummaryList } from "./summary-list.comp";

type ReceiverSummaryProps = { receiver: StaffReceiver };

/** Staff copy the mobile and the postal code, so both are Latin and left to right. */
const ReceiverSummary = ({ receiver }: ReceiverSummaryProps) => (
  <div className="next-step__receiver">
    <h3 className="panel-card__subtitle">گیرنده</h3>
    <SummaryList
      rows={[
        { label: "نام", value: receiver.name },
        { label: "شماره موبایل", value: <bdi dir="ltr">{formatStaffMobile(receiver.mobile)}</bdi> },
        { label: "نشانی", value: receiver.address },
        { label: "کد پستی", value: <bdi dir="ltr">{receiver.postalCode}</bdi> },
      ]}
    />
  </div>
);

type NextStepCardProps = {
  /** What the main button needs first, such as the tracking code. */
  children?: ReactNode;
  createdAt: string;
  /** What was made at that time. */
  createdLabel?: string;
  /** What this person has to leave to an admin. */
  followUp?: string;
  mainButton?: ReactNode;
  /** Why a deed did not work, when no other place says it. */
  notice: string | null;
  quietButtons?: ReactNode;
  /** Only while the parcel is packed. */
  receiver?: StaffReceiver;
  sentence: string;
  status: { label: string; tone: StatusTone };
};

/** The first card of the page of an order or a request: where it stands, what to do next, and the button for it. */
export function NextStepCard({
  children,
  createdAt,
  createdLabel = "ثبت سفارش",
  followUp,
  mainButton,
  notice,
  quietButtons,
  receiver,
  sentence,
  status,
}: NextStepCardProps) {
  const blocked = usePanelBlocked();

  return (
    <div className="next-step">
      <p className="next-step__status">
        <span className={`status-label status-label--${status.tone}`}>{status.label}</span>
        <span>{createdLabel}: <time dateTime={createdAt}>{formatStaffDateTime(createdAt)}</time></span>
      </p>
      <section className="panel-card">
        <h2 className="panel-card__title" tabIndex={-1}>کار بعدی</h2>
        <p className="next-step__sentence">{sentence}</p>
        {receiver && <ReceiverSummary receiver={receiver} />}
        {children}
        {(blocked || notice) && (
          <p className="panel-error" role="alert">
            {blocked && <span id={blocked.id}>{blocked.text}</span>}
            {blocked && notice && " "}
            {notice}
          </p>
        )}
        {(mainButton || quietButtons) && (
          <div className="panel-actions">
            {mainButton}
            {quietButtons}
          </div>
        )}
        {followUp && <p className="panel-note">{followUp}</p>}
      </section>
    </div>
  );
}
