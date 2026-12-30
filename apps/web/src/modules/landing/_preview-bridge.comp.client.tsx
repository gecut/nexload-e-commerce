"use client";

import { useLandingPreviewBridge } from "./preview-bridge.feature.client";

/** Mounts the connection between the preview and the panel. It draws nothing. */
export function PreviewBridge() {
  useLandingPreviewBridge();

  return null;
}
