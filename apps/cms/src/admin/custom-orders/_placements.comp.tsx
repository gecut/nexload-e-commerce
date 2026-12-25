"use client";

import type { CustomOrderStaffView } from "@repo/contracts/custom-orders";

import { type ReactNode, useId, useRef, useState } from "react";

import type { PanelRefusal } from "@/shared/ui/staff-panel.hook";

import { formatStaffDateTime, formatToman } from "@/shared/lib/staff-format.util";
import { usePanelBlocked } from "@/shared/ui/panel-blocked.provider";
import { PanelButton } from "@/shared/ui/panel-button.comp";
import { refusalAt } from "@/shared/ui/panel-notice.util";
import { PanelReasonField } from "@/shared/ui/panel-reason-field.comp";
import { SummaryList } from "@/shared/ui/summary-list.comp";

type Placement = CustomOrderStaffView["configurationSnapshot"]["placements"][number];
type StaffFile = CustomOrderStaffView["files"][number];
type FileId = StaffFile["id"];

/** Where a replaced file and a download show their refusal. */
export const filePlaces = {
  download: (fileId: FileId) => `download-${fileId}`,
  replace: (placementCode: string) => `file-${placementCode}`,
};

/** The places that a page with these files draws. A file for a place that the hat does not have stands nowhere. */
export function drawnFilePlaces(view: CustomOrderStaffView, canReplaceFile: boolean): string[] {
  const codes = view.configurationSnapshot.placements.map(({ code }) => code);

  return view.files
    .filter(({ placementCode }) => codes.includes(placementCode))
    .flatMap(({ active, id, placementCode }) => [
      filePlaces.download(id),
      ...(active && canReplaceFile ? [filePlaces.replace(placementCode)] : []),
    ]);
}

export type FileReplacement = {
  file: File;
  fileId: FileId;
  onLost: () => void;
  onUnsent: () => void;
  placementCode: string;
  reason: string;
};

type ReplaceFormProps = {
  busy: boolean;
  /** Gives `true` when the new file is saved. `onLost` empties the form when nobody knows that, `onUnsent` only the file. */
  onReplace: (input: Pick<FileReplacement, "file" | "onLost" | "onUnsent" | "reason">) => Promise<boolean>;
  refusal: string | null;
};

const ReplaceForm = ({ busy, onReplace, refusal }: ReplaceFormProps) => {
  const id = useId();
  const chooser = useRef<HTMLInputElement>(null);
  const blocked = usePanelBlocked();
  const isWaiting = busy || blocked !== null;
  const [file, setFile] = useState<File | null>(null);
  const [reason, setReason] = useState("");
  const [missing, setMissing] = useState({ file: false, reason: false });

  // The browser keeps the file in its own box, too, and would say nothing when a person chooses the same one again.
  const forgetFile = () => {
    setFile(null);
    if (chooser.current) chooser.current.value = "";
  };

  const forget = () => {
    forgetFile();
    setReason("");
  };

  const replace = async () => {
    const trimmed = reason.trim();

    setMissing({ file: file === null, reason: trimmed === "" });
    if (file === null || trimmed === "") return;
    if (await onReplace({ file, onLost: forget, onUnsent: forgetFile, reason: trimmed })) forget();
  };

  return (
    <>
      <div className="panel-field">
        <label className="field-label" htmlFor={`${id}-file`}>تعویض فایل طرح</label>
        {missing.file && <p className="panel-error" id={`${id}-error`} role="alert">فایل تازه را انتخاب کنید.</p>}
        <input
          accept=".png,.jpeg,.jpg,.pdf,.ai,.svg,.eps"
          aria-describedby={[missing.file && `${id}-error`, blocked?.id].filter(Boolean).join(" ") || undefined}
          aria-disabled={isWaiting || undefined}
          aria-invalid={missing.file}
          className="panel-input panel-input--file"
          id={`${id}-file`}
          onChange={(event) => {
            setFile(event.target.files?.[0] ?? null);
            setMissing((current) => ({ ...current, file: false }));
          }}
          onClick={(event) => {
            if (isWaiting) event.preventDefault();
          }}
          ref={chooser}
          type="file"
        />
      </div>
      <PanelReasonField
        busy={busy}
        id={`${id}-reason`}
        isMissing={missing.reason}
        label="دلیل تعویض"
        onChange={(text) => {
          setReason(text);
          setMissing((current) => ({ ...current, reason: false }));
        }}
        value={reason}
      />
      {refusal && !missing.file && !missing.reason && <p className="panel-error" role="alert">{refusal}</p>}
      <div className="panel-actions">
        <PanelButton disabled={busy} kind="quiet" onClick={() => void replace()}>تعویض فایل</PanelButton>
      </div>
    </>
  );
};

type DownloadProps = {
  busy: boolean;
  children: ReactNode;
  fileId: FileId;
  onDownload: (fileId: FileId) => void;
  refusal: string | null;
};

const Download = ({ busy, children, fileId, onDownload, refusal }: DownloadProps) => (
  <>
    {refusal && <p className="panel-error" role="alert">{refusal}</p>}
    <div className="panel-actions">
      <PanelButton
        disabled={busy}
        kind="quiet"
        onClick={() => {
          onDownload(fileId);
        }}
      >
        {children}
      </PanelButton>
    </div>
  </>
);

type PlacementPartProps = Omit<CustomOrderPlacementsProps, "placements"> & { placement: Placement };

/** One place on the hat: how it is decorated, its file now, the new one, and the earlier ones. */
const PlacementPart = ({
  busy,
  canReplaceFile,
  files,
  onDownloadFile,
  onReplaceFile,
  placement,
  refusal,
}: PlacementPartProps) => {
  const titleId = useId();
  const own = files.filter(({ placementCode }) => placementCode === placement.code);
  const current = own.find(({ active }) => active);
  const earlier = own.filter(({ active }) => !active);
  const download = (fileId: FileId) => ({
    busy,
    fileId,
    onDownload: onDownloadFile,
    refusal: refusalAt(refusal, filePlaces.download(fileId)),
  });

  return (
    <div aria-labelledby={titleId} className="design-part" role="group">
      <h4 className="design-part__title" id={titleId}>
        <strong>{placement.title}</strong>
        {` — ${placement.methodTitle} (${formatToman(placement.unitPrice)} برای هر عدد)`}
      </h4>
      {current ? (
        <>
          <SummaryList
            rows={[
              { label: "فایل فعلی", value: <bdi dir="ltr">{current.filename}</bdi> },
              { label: "فرستنده", value: current.uploadedBy.name },
            ]}
          />
          <Download {...download(current.id)}>دانلود فایل فعلی</Download>
        </>
      ) : <p className="panel-note">هنوز فایلی فرستاده نشده است.</p>}
      {canReplaceFile && current && (
        <ReplaceForm
          busy={busy}
          onReplace={(input) => onReplaceFile({ ...input, fileId: current.id, placementCode: placement.code })}
          refusal={refusalAt(refusal, filePlaces.replace(placement.code))}
        />
      )}
      {earlier.length > 0 && (
        <div>
          <h5 className="panel-card__subtitle">فایل‌های قبلی</h5>
          <ul className="panel-entries">
            {earlier.map(({ id, replacedAt, replacementReason, uploadedBy }) => (
              <li key={id}>
                <p>{replacementReason ?? "تعویض‌شده"}</p>
                <p className="panel-entries__meta">
                  <span>{uploadedBy.name}</span>
                  {replacedAt && <time dateTime={replacedAt}>{formatStaffDateTime(replacedAt)}</time>}
                </p>
                <Download {...download(id)}>دانلود</Download>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export type CustomOrderPlacementsProps = {
  /** A deed runs, and all buttons wait. */
  busy: boolean;
  canReplaceFile: boolean;
  files: StaffFile[];
  onDownloadFile: (fileId: FileId) => void;
  onReplaceFile: (input: FileReplacement) => Promise<boolean>;
  placements: Placement[];
  refusal: PanelRefusal | null;
};

/** What is printed or embroidered on the hat, and the file for each place. */
export const CustomOrderPlacements = ({ placements, ...part }: CustomOrderPlacementsProps) => (
  <section className="design-part">
    <h3 className="panel-card__subtitle">چاپ، گلدوزی و فایل‌ها</h3>
    {placements.length === 0
      ? <p className="panel-note">بدون چاپ و گلدوزی</p>
      : placements.map((placement) => <PlacementPart {...part} key={placement.code} placement={placement} />)}
  </section>
);
