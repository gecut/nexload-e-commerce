"use client";

import type { CustomOrderStaffView } from "@repo/contracts/custom-orders";

import { useState } from "react";

import { formatMoney, money } from "@nexload-sdk/persian/money";

import { formatAdminTimestamp } from "./_timestamp.util";

type Placement = CustomOrderStaffView["configurationSnapshot"]["placements"][number];
type StaffFile = CustomOrderStaffView["files"][number];
type FileId = StaffFile["id"];

export type ReplaceFilePayload = {
  contentBase64: string;
  fileId: FileId;
  filename: string;
  placementCode: string;
  reason: string;
};

export type CustomOrderPlacementsProps = {
  busy: boolean;
  canReplaceFile: boolean;
  files: StaffFile[];
  onDownloadFile: (fileId: FileId) => Promise<void>;
  onReplaceFile?: (payload: ReplaceFilePayload) => Promise<void>;
  placements: Placement[];
};

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const comma = result.indexOf(",");

      resolve(comma === -1 ? result : result.slice(comma + 1));
    };
    reader.onerror = () => reject(reader.error ?? new Error("File read failed"));
    reader.readAsDataURL(file);
  });
}

type PlacementRowProps = {
  activeFile: StaffFile | undefined;
  busy: boolean;
  canReplaceFile: boolean;
  history: StaffFile[];
  onDownloadFile: (fileId: FileId) => Promise<void>;
  onReplaceFile?: (payload: ReplaceFilePayload) => Promise<void>;
  placement: Placement;
};

const PlacementRow = ({
  activeFile,
  busy,
  canReplaceFile,
  history,
  onDownloadFile,
  onReplaceFile,
  placement,
}: PlacementRowProps) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [reason, setReason] = useState("");

  const submitReplacement = async () => {
    if (!activeFile || !selectedFile || !onReplaceFile || reason.trim() === "") return;
    const contentBase64 = await readFileAsBase64(selectedFile);

    await onReplaceFile({
      contentBase64,
      fileId: activeFile.id,
      filename: selectedFile.name,
      placementCode: placement.code,
      reason: reason.trim(),
    });
    setSelectedFile(null);
    setReason("");
  };

  return (
    <div
      style={{
        border: "1px solid var(--theme-border-color)",
        borderRadius: "6px",
        marginBottom: "8px",
        padding: "10px",
      }}
    >
      <p style={{ margin: "0 0 6px" }}>
        <strong>{placement.title}</strong>
        {" — "}
        {placement.methodTitle}
        {" ("}
        {formatMoney(money(placement.unitPrice, "IRT"))}
        {" برای هر عدد)"}
      </p>

      {activeFile ? (
        <div style={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: "8px" }}>
          <span>
            فایل فعال: <bdi dir="ltr">{activeFile.filename}</bdi>
            {" — آپلودکننده: "}
            {activeFile.uploadedBy.name}
          </span>
          <button
            className="btn btn--style-secondary btn--size-small"
            disabled={busy}
            onClick={() => void onDownloadFile(activeFile.id)}
            type="button"
          >
            دانلود فایل فعال
          </button>
        </div>
      ) : (
        <p style={{ margin: 0 }}>فایل فعالی ثبت نشده است.</p>
      )}

      {canReplaceFile && activeFile ? (
        <div style={{ display: "grid", gap: "6px", marginTop: "8px" }}>
          <label htmlFor={`replace-file-${placement.code}`}>جایگزینی فایل طرح</label>
          <input
            accept=".png,.jpeg,.jpg,.pdf,.ai,.svg,.eps"
            id={`replace-file-${placement.code}`}
            onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
            type="file"
          />
          <label htmlFor={`replace-reason-${placement.code}`}>دلیل جایگزینی (الزامی)</label>
          <input
            autoComplete="off"
            id={`replace-reason-${placement.code}`}
            maxLength={500}
            onChange={(event) => setReason(event.target.value)}
            value={reason}
          />
          <div>
            <button
              className="btn btn--style-secondary btn--size-small"
              disabled={busy || !selectedFile || reason.trim() === ""}
              onClick={() => void submitReplacement()}
              type="button"
            >
              ثبت جایگزینی فایل
            </button>
          </div>
        </div>
      ) : null}

      {history.length > 0 ? (
        <div style={{ marginTop: "8px" }}>
          <strong>تاریخچه فایل‌های قبلی:</strong>
          <ul style={{ margin: "4px 0 0", paddingInlineStart: "18px" }}>
            {history.map((item) => (
              <li key={String(item.id)}>
                {item.replacementReason ?? "جایگزین‌شده"}
                {item.replacedAt
                  ? ` — ${formatAdminTimestamp(item.replacedAt)}`
                  : null}
                {" — "}
                {item.uploadedBy.name}
                {" "}
                <button
                  className="btn btn--style-none btn--size-small"
                  disabled={busy}
                  onClick={() => void onDownloadFile(item.id)}
                  type="button"
                >
                  دانلود
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
};

/** Placements with decoration method, active file download, replacement form and file history. */
export const CustomOrderPlacements = ({
  busy,
  canReplaceFile,
  files,
  onDownloadFile,
  onReplaceFile,
  placements,
}: CustomOrderPlacementsProps) => {
  if (placements.length === 0) {
    return (
      <div className="custom-order-actions__placements">
        <h4>تزئینات و فایل‌های طرح</h4>
        <p>بدون تزئین</p>
      </div>
    );
  }

  return (
    <div className="custom-order-actions__placements">
      <h4>تزئینات و فایل‌های طرح</h4>
      {placements.map((placement) => {
        const placementFiles = files.filter((file) => file.placementCode === placement.code);
        const activeFile = placementFiles.find((file) => file.active);
        const history = placementFiles.filter((file) => !file.active);

        return (
          <PlacementRow
            activeFile={activeFile}
            busy={busy}
            canReplaceFile={canReplaceFile}
            history={history}
            key={placement.code}
            onDownloadFile={onDownloadFile}
            onReplaceFile={onReplaceFile}
            placement={placement}
          />
        );
      })}
    </div>
  );
};
