import type { PanelRefusal } from "./staff-panel.hook";

/** The sentence of a refusal at the place that asks for it, or null. */
export function refusalAt(refusal: PanelRefusal | null, place: string): string | null {
  return refusal?.place === place ? refusal.text : null;
}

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
