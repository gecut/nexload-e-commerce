import type { CustomOrderStaffView } from "@repo/contracts/custom-orders";

type StaffFile = CustomOrderStaffView["files"][number];

/** The bytes of one artwork file as `downloadFile` returns them. */
export type DownloadedFilePreview = {
  contentBase64: string;
  filename: string;
  mimeType: string;
};

/** Whether a file is a PNG or JPEG image the browser can show as a thumbnail. */
export function isRasterImage(mimeType: string): boolean {
  return mimeType === "image/png" || mimeType === "image/jpeg";
}

/**
 * The ids of the files whose bytes the panel downloads for the print card: active raster images only. PDF, AI,
 * EPS and SVG artwork can reach 20 MB and has no thumbnail, so the card shows its filename instead.
 */
export function previewFileIds(files: readonly StaffFile[]): string[] {
  return files
    .filter((file) => file.active && isRasterImage(file.mimeType))
    .map((file) => String(file.id));
}
