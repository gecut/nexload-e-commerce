import type { CustomOrderStaffView } from "@repo/contracts/custom-orders";

import { formatNumber } from "@nexload-sdk/persian/digits";

import { ColorSizeTable } from "./_color-size-table.comp";
import { type DownloadedFilePreview, isRasterImage } from "./_file-preview.util";
import { colorSizeSheet } from "./fabric-need.util";

type StaffFile = CustomOrderStaffView["files"][number];

export type WorkshopPrintCardProps = {
  filePreviews: Record<string, DownloadedFilePreview>;
  view: CustomOrderStaffView;
};

const workshopStages = [
  "برش",
  "دوخت",
  "تزئین",
  "کنترل کیفیت",
  "بسته‌بندی",
] as const;

/*
 * In print only the card and the elements that contain it stay, in normal flow: a long card runs onto the next
 * page and prints once. The containers lose their screen layout (fixed heights, overflow, offsets) so nothing clips it.
 */
const printStyles = `
  .custom-order-print-card {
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
    body *:not(:has(.custom-order-print-card)):not(.custom-order-print-card):not(.custom-order-print-card *) {
      display: none !important;
    }
    body :has(.custom-order-print-card) {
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
    .custom-order-print-card {
      color: #000000 !important;
      display: block !important;
      font-size: 12pt;
      line-height: 1.5;
    }
    .custom-order-print-card__unbroken {
      break-inside: avoid;
    }
  }
`;

const badgeStyle = {
  border: "1px solid #000000",
  display: "inline-block",
  fontSize: "10pt",
  padding: "2px 6px",
} as const;

function fileExtensionLabel(file: StaffFile): string {
  const dot = file.filename.lastIndexOf(".");

  return dot !== -1 && dot < file.filename.length - 1 ? file.filename.slice(dot + 1).toUpperCase() : file.mimeType.toUpperCase();
}

type PlacementArtworkProps = { file: StaffFile | undefined; preview: DownloadedFilePreview | undefined; title: string };

/** The thumbnail of a loaded raster preview, the filename badge of any other active file, or «بدون فایل». */
const PlacementArtwork = ({ file, preview, title }: PlacementArtworkProps) => {
  if (!file) return <span style={badgeStyle}>بدون فایل</span>;
  if (preview && isRasterImage(preview.mimeType)) {
    return (
      // A base64 data URL of a private artwork file, shown only on the printed card: there is nothing for
      // `next/image` to optimize or cache.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        alt={title}
        src={`data:${preview.mimeType};base64,${preview.contentBase64}`}
        style={{ display: "block", maxHeight: "90px", maxWidth: "100%", objectFit: "contain" }}
      />
    );
  }

  return (
    <span style={{ ...badgeStyle, fontWeight: 700 }}>
      {fileExtensionLabel(file)} — <bdi dir="ltr">{file.filename}</bdi>
    </span>
  );
};

/** Plain black-on-white A4 portrait workshop card, hidden on screen and shown alone in `@media print`. */
export const WorkshopPrintCard = ({ filePreviews, view }: WorkshopPrintCardProps) => {
  const { configurationSnapshot: snapshot, files, notes, order } = view;
  const activeByPlacement = new Map(files.filter((file) => file.active).map((file) => [file.placementCode, file]));

  return (
    <div aria-hidden="true" className="custom-order-print-card" dir="rtl">
      <style>{printStyles}</style>

      <header style={{ borderBottom: "2px solid #000000", marginBottom: "12px", paddingBottom: "8px" }}>
        <h1 style={{ fontSize: "16pt", margin: 0 }}>
          کارت کارگاه — سفارش <bdi dir="ltr">{order.number}</bdi>
        </h1>
        <p style={{ margin: "4px 0 0" }}>
          <strong>مدل:</strong> {snapshot.model.title}
          {" | "}
          <strong>پارچه:</strong> {snapshot.fabric.title}
          {" | "}
          <strong>تعداد کل:</strong> {formatNumber(order.totalQuantity)}
        </p>
      </header>

      <section style={{ marginBottom: "12px" }}>
        <h2 style={{ fontSize: "13pt", margin: "0 0 4px" }}>جدول رنگ × سایز و نیاز پارچه</h2>
        <ColorSizeTable borderColor="#000000" sheet={colorSizeSheet(snapshot)} totalQuantity={order.totalQuantity} />
      </section>

      <section style={{ marginBottom: "12px" }}>
        <h2 style={{ fontSize: "13pt", margin: "0 0 4px" }}>تزئینات و فایل‌ها</h2>
        {snapshot.placements.length === 0 ? (
          <p style={{ margin: 0 }}>بدون تزئین</p>
        ) : (
          <div style={{ display: "grid", gap: "8px", gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
            {snapshot.placements.map((placement) => {
              const file = activeByPlacement.get(placement.code);

              return (
                <div className="custom-order-print-card__unbroken" key={placement.code} style={{ border: "1px solid #000000", padding: "6px 8px" }}>
                  <p style={{ margin: "0 0 4px" }}>
                    <strong>{placement.title}</strong> — {placement.methodTitle}
                  </p>
                  <PlacementArtwork
                    file={file}
                    preview={file ? filePreviews[String(file.id)] : undefined}
                    title={placement.title}
                  />
                </div>
              );
            })}
          </div>
        )}
      </section>

      {notes ? (
        <section style={{ marginBottom: "12px" }}>
          <h2 style={{ fontSize: "13pt", margin: "0 0 4px" }}>یادداشت مشتری</h2>
          <p style={{ border: "1px solid #000000", margin: 0, padding: "6px 8px", whiteSpace: "pre-wrap" }}>{notes}</p>
        </section>
      ) : null}

      <section className="custom-order-print-card__unbroken">
        <h2 style={{ fontSize: "13pt", margin: "0 0 6px" }}>مراحل کنترل کارگاه</h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "16px" }}>
          {workshopStages.map((stage) => (
            <label key={stage} style={{ alignItems: "center", display: "inline-flex", gap: "6px" }}>
              <span
                aria-hidden="true"
                style={{ border: "1.5px solid #000000", display: "inline-block", height: "14px", width: "14px" }}
              />
              {stage}
            </label>
          ))}
        </div>
      </section>
    </div>
  );
};
