"use client";

import { type Dispatch, useEffect, useRef } from "react";

import type { ArtworkPick } from "./_wizard-state.util";

import { type ArtworkSettings, checkArtworkFile, isPreviewableImage, type WizardAction } from "./_wizard-flow.util";

/**
 * Choosing and removing placement artwork: a refused file is reported and not kept; PNG and JPEG
 * files get a thumbnail URL, released when the file is replaced or removed and when the page leaves.
 */
export function useArtworkFiles({
  dispatch,
  files,
  settings,
}: {
  dispatch: Dispatch<WizardAction>;
  files: Record<string, ArtworkPick>;
  settings: ArtworkSettings;
}) {
  const previewUrls = useRef(new Set<string>());

  useEffect(() => {
    const urls = previewUrls.current;

    return () => {
      for (const url of urls) URL.revokeObjectURL(url);
    };
  }, []);

  const revokePreview = (code: string) => {
    const url = files[code]?.previewUrl;

    if (!url) return;
    URL.revokeObjectURL(url);
    previewUrls.current.delete(url);
  };

  const selectFile = (code: string, file: File) => {
    const message = checkArtworkFile(file, settings);

    if (message) {
      dispatch({ code, message, type: "reject-file" });

      return;
    }
    revokePreview(code);
    const previewUrl = isPreviewableImage(file.name) ? URL.createObjectURL(file) : null;

    if (previewUrl) previewUrls.current.add(previewUrl);
    dispatch({ code, pick: { file, previewUrl }, type: "pick-file" });
  };

  const removeFile = (code: string) => {
    revokePreview(code);
    dispatch({ code, type: "remove-file" });
  };

  return { removeFile, selectFile };
}
