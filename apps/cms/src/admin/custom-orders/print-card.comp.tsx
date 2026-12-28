import type { CustomOrderStaffView } from "@repo/contracts/custom-orders";

import { PrintSection, PrintSheet, PrintTickBox } from "@/shared/ui/print-sheet.comp";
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

/** The card that goes with a custom order through the workshop. */
export const WorkshopPrintCard = ({ filePreviews, view }: WorkshopPrintCardProps) => {
  const { configurationSnapshot: snapshot, files, notes, order } = view;
  const activeByPlacement = new Map(files.filter((file) => file.active).map((file) => [file.placementCode, file]));

  return (
    <PrintSheet
      head={(
        <p style={{ margin: "4px 0 0" }}>
          <strong>مدل:</strong> {snapshot.model.title}
          {" | "}
          <strong>پارچه:</strong> {snapshot.fabric.title}
          {" | "}
          <strong>تعداد کل:</strong> {formatNumber(order.totalQuantity)}
        </p>
      )}
      title={<>کارت کارگاه — سفارش <bdi dir="ltr">{order.number}</bdi></>}
    >
      <PrintSection title="جدول رنگ × سایز و نیاز پارچه">
        <ColorSizeTable borderColor="#000000" sheet={colorSizeSheet(snapshot)} totalQuantity={order.totalQuantity} />
      </PrintSection>

      <PrintSection title="تزئینات و فایل‌ها">
        {snapshot.placements.length === 0 ? (
          <p style={{ margin: 0 }}>بدون تزئین</p>
        ) : (
          <div style={{ display: "grid", gap: "8px", gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
            {snapshot.placements.map((placement) => {
              const file = activeByPlacement.get(placement.code);

              return (
                <div className="print-sheet__unbroken" key={placement.code} style={{ border: "1px solid #000000", padding: "6px 8px" }}>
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
      </PrintSection>

      {notes ? (
        <PrintSection title="یادداشت مشتری">
          <p style={{ border: "1px solid #000000", margin: 0, padding: "6px 8px", whiteSpace: "pre-wrap" }}>{notes}</p>
        </PrintSection>
      ) : null}

      <PrintSection isUnbroken title="مراحل کنترل کارگاه">
        <div style={{ display: "flex", flexWrap: "wrap", gap: "16px" }}>
          {workshopStages.map((stage) => (
            <label key={stage} style={{ alignItems: "center", display: "inline-flex", gap: "6px" }}>
              <PrintTickBox />
              {stage}
            </label>
          ))}
        </div>
      </PrintSection>
    </PrintSheet>
  );
};
