import { orderReturnBounds } from "@repo/contracts/return-labels";

import { formatNumber } from "@/shared/lib";

type PhotoSize = { height: number; width: number };

/** Enough to see a defect, and small enough to send over a slow phone connection. */
const LONGEST_SIDE_PX = 2_000;

/** The size a photo is sent in: its own, or its shape within the longest side. */
export function fitPhoto({ height, width }: PhotoSize): PhotoSize {
  const scale = Math.min(1, LONGEST_SIDE_PX / Math.max(height, width));

  return {
    height: Math.max(1, Math.round(height * scale)),
    width: Math.max(1, Math.round(width * scale)),
  };
}

/** The picked files that still fit beside the photos already there, and why some were left out. */
export function photosToAdd(
  currentCount: number,
  picked: readonly File[],
): { error: null | string; files: File[] } {
  const files = picked.slice(
    0,
    Math.max(0, orderReturnBounds.photos - currentCount),
  );

  return {
    error:
      files.length < picked.length
        ? `حداکثر ${formatNumber(orderReturnBounds.photos)} عکس می‌توانید بفرستید. بقیه اضافه نشدند.`
        : null,
    files,
  };
}
