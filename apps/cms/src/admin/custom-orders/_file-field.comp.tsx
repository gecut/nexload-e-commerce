import type { Ref } from "react";

import { usePanelBlocked } from "@/shared/ui/panel-blocked.provider";

const NO_FILE = "فایلی انتخاب نشده است";

type FileFieldProps = {
  busy: boolean;
  file: File | null;
  id: string;
  /** The deed was tried without a file. */
  isMissing: boolean;
  label: string;
  onChange: (file: File | null) => void;
  ref?: Ref<HTMLInputElement>;
};

/**
 * The choice of an artwork file. The browser writes its own words into a file box, in its own language. So the box is
 * drawn here, and the real one lies over it without being seen: it still takes the click, the keyboard and a dropped file.
 */
export function FileField({ busy, file, id, isMissing, label, onChange, ref }: FileFieldProps) {
  const blocked = usePanelBlocked();
  const isWaiting = busy || blocked !== null;

  return (
    <div className="panel-field">
      <label className="field-label" htmlFor={id}>{label}</label>
      {isMissing && <p className="panel-error" id={`${id}-error`} role="alert">فایل تازه را انتخاب کنید.</p>}
      <div className="panel-input panel-file">
        <span aria-hidden="true" className="panel-file__button">انتخاب فایل</span>
        <span className="panel-file__name" id={`${id}-name`}>{file ? <bdi dir="ltr">{file.name}</bdi> : NO_FILE}</span>
        <input
          accept=".png,.jpeg,.jpg,.pdf,.ai,.svg,.eps"
          aria-describedby={[isMissing && `${id}-error`, `${id}-name`, blocked?.id].filter(Boolean).join(" ")}
          aria-disabled={isWaiting || undefined}
          aria-invalid={isMissing}
          className="panel-file__input"
          id={id}
          onChange={(event) => {
            onChange(event.target.files?.[0] ?? null);
          }}
          onClick={(event) => {
            if (isWaiting) event.preventDefault();
          }}
          ref={ref}
          title={file?.name ?? NO_FILE}
          type="file"
        />
      </div>
    </div>
  );
}
