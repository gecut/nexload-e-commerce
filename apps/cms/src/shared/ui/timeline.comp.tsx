import { match } from "ts-pattern";

import { formatStaffDateTime } from "@/shared/lib/staff-format.util";

type TimelineEntry = {
  actor: string;
  actorType: "customer" | "service" | "staff" | "system";
  at: string;
  /** The tracking code that this entry wrote. */
  code?: string;
  note?: string;
  title: string;
};

/** What the shop did by itself has one name; the stored one is that name again or the technical name of a gateway. */
function actorText({ actor, actorType }: TimelineEntry): string {
  return match(actorType)
    .with("customer", () => `مشتری: ${actor}`)
    .with("staff", () => `همکار: ${actor}`)
    .with("service", "system", () => "سامانه")
    .exhaustive();
}

type TimelineProps = { entries: TimelineEntry[] };

/** The closed history of an order, in the order of the entries. */
export function Timeline({ entries }: TimelineProps) {
  return (
    <details className="timeline">
      <summary><h2>تاریخچه سفارش</h2></summary>
      {entries.length === 0 ? <p className="panel-note">هنوز کاری برای این سفارش ثبت نشده است.</p> : (
        <ol className="timeline__entries">
          {entries.map((entry, index) => (
            <li key={`${entry.at}-${index}`}>
              <p className="timeline__title">
                <strong>{entry.title}</strong>
                {entry.code && <bdi dir="ltr">{entry.code}</bdi>}
              </p>
              {entry.note && <p className="timeline__note">{entry.note}</p>}
              <p className="timeline__meta">
                <span>{actorText(entry)}</span>
                <time dateTime={entry.at}>{formatStaffDateTime(entry.at)}</time>
              </p>
            </li>
          ))}
        </ol>
      )}
    </details>
  );
}
