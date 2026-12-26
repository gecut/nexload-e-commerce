import type { ReactNode } from "react";

type SummaryRow = {
  /** For a row that names the part of the page around it. */
  id?: string;
  label: string;
  value: ReactNode;
};

type SummaryListProps = { rows: SummaryRow[] };

/** Stored facts of an order: each label with its value. */
export function SummaryList({ rows }: SummaryListProps) {
  return (
    <dl className="summary-list">
      {rows.map(({ id, label, value }) => (
        <div className="summary-list__row" id={id} key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
