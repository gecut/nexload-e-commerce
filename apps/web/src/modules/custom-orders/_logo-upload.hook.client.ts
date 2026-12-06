"use client";

import { type Dispatch, type SetStateAction, useEffect, useRef } from "react";

import type { CustomOrderFormState } from "./_form.types";

export type CustomOrderLogoUploadInput = {
  setError: Dispatch<SetStateAction<string>>;
  setForm: Dispatch<SetStateAction<CustomOrderFormState>>;
};

/** Reads a chosen logo into an object URL; a newer pick or an unmount drops a pending one. */
export function useCustomOrderLogoUpload({ setError, setForm }: CustomOrderLogoUploadInput) {
  const uploadRevision = useRef(0);
  useEffect(
    () => () => {
      uploadRevision.current += 1;
    },
    [],
  );
  async function uploadLogo(file: File | undefined) {
    if (!file) return;
    const revision = ++uploadRevision.current;

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setError("یک فایل تصویری معتبر انتخاب کنید.");

      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("برای دمو تصویری کوچک‌تر از ۵ مگابایت انتخاب کنید.");

      return;
    }
    const url = URL.createObjectURL(file);

    try {
      const image = new window.Image();
      image.src = url;
      await image.decode();
      if (revision !== uploadRevision.current) {
        URL.revokeObjectURL(url);

        return;
      }
      setError("");
      setForm((current) => ({
        ...current,
        logoFile: file,
        logoName: file.name,
        logoUrl: url,
      }));
    } catch {
      URL.revokeObjectURL(url);
      if (revision === uploadRevision.current)
        setError("تصویر خوانده نشد؛ فایل سالم دیگری انتخاب کنید.");
    }
  }

  return uploadLogo;
}
