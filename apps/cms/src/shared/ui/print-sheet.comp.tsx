import type { ReactNode } from "react";

/*
 * In print only the sheet and the elements that contain it stay, in normal flow: a long sheet runs onto the next
 * page and prints once. The containers lose their screen layout (fixed heights, overflow, offsets) so nothing clips it.
 */
const printStyles = `
  .print-sheet {
    display: none;
  }
  @media print {
    @page {
      size: A4 portrait;
      margin: 10mm;
    }
    html,
    body {
      background: #ffffff !important;
      height: auto !important;
      overflow: visible !important;
    }
    body *:not(:has(.print-sheet)):not(.print-sheet):not(.print-sheet *) {
      display: none !important;
    }
    body :has(.print-sheet) {
      background: #ffffff !important;
      border: 0 !important;
      box-shadow: none !important;
      display: block !important;
      height: auto !important;
      margin: 0 !important;
      max-height: none !important;
      min-height: 0 !important;
      overflow: visible !important;
      padding: 0 !important;
      position: static !important;
      transform: none !important;
      width: auto !important;
    }
    .print-sheet {
      color: #000000 !important;
      display: block !important;
      font-size: 12pt;
      line-height: 1.5;
      overflow-wrap: break-word;
      /* Half of the outer line of a table stands outside of it, and the edge of the page would cut it. */
      padding-inline: 1px;
    }
    .print-sheet tr,
    .print-sheet__unbroken {
      break-inside: avoid;
    }
    .print-sheet h2 {
      break-after: avoid;
    }
  }
`;

type PrintSectionProps = {
  children: ReactNode;
  /** The section stays on one page; only for a short one. */
  isUnbroken?: boolean;
  title: string;
};

/** One titled part of a sheet. */
export const PrintSection = ({ children, isUnbroken = false, title }: PrintSectionProps) => (
  <section className={isUnbroken ? "print-sheet__unbroken" : undefined} style={{ marginBottom: "12px" }}>
    <h2 style={{ fontSize: "13pt", margin: "0 0 4px" }}>{title}</h2>
    {children}
  </section>
);

/** An empty box to tick with a pen. */
export const PrintTickBox = () => (
  <span
    aria-hidden="true"
    style={{ border: "1.5px solid #000000", display: "inline-block", height: "14px", width: "14px" }}
  />
);

type PrintSheetProps = {
  children: ReactNode;
  /** The lines below the title. */
  head?: ReactNode;
  title: ReactNode;
};

/**
 * A plain black-on-white A4 document of an order page: hidden on screen, and alone on the paper. A page mounts one
 * sheet at a time, because two would both print.
 */
export function PrintSheet({ children, head, title }: PrintSheetProps) {
  return (
    <div aria-hidden="true" className="print-sheet" dir="rtl">
      <style>{printStyles}</style>
      <header style={{ borderBottom: "2px solid #000000", marginBottom: "12px", paddingBottom: "8px" }}>
        <h1 style={{ fontSize: "16pt", margin: 0 }}>{title}</h1>
        {head}
      </header>
      {children}
    </div>
  );
}
