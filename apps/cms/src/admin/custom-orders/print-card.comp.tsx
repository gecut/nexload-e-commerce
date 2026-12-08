import type { CustomOrderStaffView } from "@repo/contracts/custom-orders";

import { formatNumber } from "@nexload-sdk/persian/digits";

import { formatOrderFabricNeeds } from "./fabric-need.util";

export type DownloadedFilePreview = {
  contentBase64: string;
  filename: string;
  mimeType: string;
};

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

function fileExtensionLabel(filename: string, mimeType: string): string {
  const dot = filename.lastIndexOf(".");

  if (dot !== -1 && dot < filename.length - 1) {
    return filename.slice(dot + 1).toUpperCase();
  }

  return mimeType.toUpperCase();
}

function isRasterPreview(mimeType: string): boolean {
  return mimeType === "image/png" || mimeType === "image/jpeg";
}

/** Plain black-on-white A4 portrait workshop card, hidden on screen and shown in `@media print`. */
export const WorkshopPrintCard = ({ filePreviews, view }: WorkshopPrintCardProps) => {
  const { configurationSnapshot: snapshot, files, notes, order } = view;
  const activeByPlacement = new Map(
    files.filter((file) => file.active).map((file) => [file.placementCode, file]),
  );
  const sizeColumns: { idKey: string; title: string }[] = [];
  const seenSizes = new Set<string>();

  for (const color of snapshot.colors) {
    for (const size of color.sizes) {
      const idKey = String(size.sizeId);

      if (!seenSizes.has(idKey)) {
        seenSizes.add(idKey);
        sizeColumns.push({ idKey, title: size.title });
      }
    }
  }

  const fabricSummary = formatOrderFabricNeeds({
    boltLengthCm: snapshot.fabric.boltLengthCm,
    colors: snapshot.colors,
    consumptionCm: snapshot.model.consumptionCm,
  });

  return (
    <div aria-hidden="true" className="custom-order-print-card" dir="rtl">
      <style>{`
        .custom-order-print-card {
          display: none;
        }
        @media print {
          @page {
            size: A4 portrait;
            margin: 10mm;
          }
          body * {
            visibility: hidden !important;
          }
          .custom-order-print-card,
          .custom-order-print-card * {
            visibility: visible !important;
          }
          .custom-order-print-card {
            display: block !important;
            position: fixed;
            inset: 0;
            background: #ffffff !important;
            color: #000000 !important;
            padding: 8mm;
            font-size: 12pt;
            line-height: 1.5;
            page-break-after: always;
          }
          .custom-order-print-card table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 8px;
          }
          .custom-order-print-card th,
          .custom-order-print-card td {
            border: 1px solid #000000;
            padding: 4px 6px;
          }
        }
      `}</style>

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
        <h2 style={{ fontSize: "13pt", margin: "0 0 4px" }}>نیاز پارچه</h2>
        <p style={{ margin: 0 }}>{fabricSummary}</p>
      </section>

      <section style={{ marginBottom: "12px" }}>
        <h2 style={{ fontSize: "13pt", margin: "0 0 4px" }}>جدول رنگ × سایز</h2>
        <table>
          <thead>
            <tr>
              <th style={{ textAlign: "start" }}>رنگ</th>
              {sizeColumns.map((col) => (
                <th key={col.idKey} style={{ textAlign: "center" }}>{col.title}</th>
              ))}
              <th style={{ textAlign: "center" }}>جمع</th>
            </tr>
          </thead>
          <tbody>
            {snapshot.colors.map((color) => {
              const bySize = new Map(color.sizes.map((size) => [String(size.sizeId), size.quantity]));

              return (
                <tr key={color.code}>
                  <td>{color.title}</td>
                  {sizeColumns.map((col) => {
                    const qty = bySize.get(col.idKey) ?? 0;

                    return (
                      <td key={col.idKey} style={{ textAlign: "center" }}>
                        {qty > 0 ? formatNumber(qty) : "—"}
                      </td>
                    );
                  })}
                  <td style={{ fontWeight: 700, textAlign: "center" }}>{formatNumber(color.quantity)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section style={{ marginBottom: "12px" }}>
        <h2 style={{ fontSize: "13pt", margin: "0 0 4px" }}>تزئینات و فایل‌ها</h2>
        {snapshot.placements.length === 0 ? (
          <p style={{ margin: 0 }}>بدون تزئین</p>
        ) : (
          <div style={{ display: "grid", gap: "8px", gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
            {snapshot.placements.map((placement) => {
              const activeFile = activeByPlacement.get(placement.code);
              const preview = activeFile ? filePreviews[String(activeFile.id)] : undefined;

              return (
                <div
                  key={placement.code}
                  style={{ border: "1px solid #000000", padding: "6px 8px" }}
                >
                  <p style={{ margin: "0 0 4px" }}>
                    <strong>{placement.title}</strong> — {placement.methodTitle}
                  </p>
                  {preview ? (
                    isRasterPreview(preview.mimeType) ? (
                      // A base64 data URL of a private artwork file, shown only on the printed card: there is
                      // nothing for `next/image` to optimize or cache.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        alt={placement.title}
                        src={`data:${preview.mimeType};base64,${preview.contentBase64}`}
                        style={{ display: "block", maxHeight: "90px", maxWidth: "100%", objectFit: "contain" }}
                      />
                    ) : (
                      <span
                        style={{
                          border: "1px solid #000000",
                          display: "inline-block",
                          fontSize: "10pt",
                          fontWeight: 700,
                          padding: "2px 6px",
                        }}
                      >
                        {fileExtensionLabel(preview.filename, preview.mimeType)} — <bdi dir="ltr">{preview.filename}</bdi>
                      </span>
                    )
                  ) : (
                    <span style={{ border: "1px solid #000000", display: "inline-block", fontSize: "10pt", padding: "2px 6px" }}>
                      فایل ثبت‌شده
                    </span>
                  )}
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

      <section>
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
