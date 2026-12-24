import type { PanelRefusal } from "./staff-panel.hook";

/**
 * The red text of the first card: why the buttons wait, and a refusal that stands nowhere else. `drawnPlaces` are the
 * places that show their own refusal now; the block of any other place is closed or gone, or it is the main button.
 */
export function panelNotice(input: {
  blocked: string | null;
  drawnPlaces: readonly string[];
  refusal: PanelRefusal | null;
}): string | null {
  const { blocked, drawnPlaces, refusal } = input;
  const unseen = refusal && !drawnPlaces.includes(refusal.place) ? refusal.text : null;

  return [blocked, unseen].filter((text) => text !== null).join(" ") || null;
}
