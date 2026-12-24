import type { ReactNode } from "react";

type SummaryListProps = { rows: { label: string; value: ReactNode }[] };

/** Stored facts of an order: each label with its value. */
export function SummaryList({ rows }: SummaryListProps) {
  return (
    <dl className="summary-list">
      {rows.map(({ label, value }) => (
        <div className="summary-list__row" key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
