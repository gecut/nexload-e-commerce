import { formatNumber } from "@/shared/lib/format";

/** The label of one gallery image: slide, thumbnail and lightbox thumbnail share it. */
export function galleryImageLabel(index: number, total: number): string {
  return `نمایش تصویر ${formatNumber(index + 1)} از ${formatNumber(total)}`;
}
