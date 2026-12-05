import type { OverlayId } from "@/shared/ui/overlay";

/**
 * Whether an open catalog sheet must unmount at once because another overlay
 * took the screen. A sheet that closed (no active overlay) stays mounted until
 * its exit transition completes: the completion callback applies the pending
 * choice and then unmounts it. Unmounting it earlier drops the choice.
 */
export function sheetLostToOtherOverlay(
  activeOverlay: OverlayId | null,
): boolean {
  return (
    activeOverlay !== null &&
    activeOverlay !== "sort-sheet" &&
    activeOverlay !== "filter-sheet"
  );
}
