/** The part of a DOM element the guard needs, so the rule runs without a browser. */
type Selectable = { closest: (selector: string) => unknown };

/** What a visitor of the page can press. */
const controls = "a, button, input, select, textarea, label, summary, [role=button]";

/** Text fields: typing stays, because Enter alone would send them. */
const fields = "input, select, textarea";

/** What only moves or opens something inside the page: jumps, the questions and their filter. */
const pageControls =
  'a[href^="#"], #faq button[aria-expanded], #faq [role=radio]';

/**
 * Whether the preview swallows this press. Nothing that leaves the page or changes a cart, a list or
 * an account may work there; scrolling, dragging a row, jumping and reading a question may.
 */
export function isPressBlocked(target: Selectable): boolean {
  return target.closest(controls) !== null && target.closest(pageControls) === null;
}

/** Whether the preview swallows this key: Enter on anything it blocks, and Space where it would press. */
export function isKeyBlocked(target: Selectable, key: string): boolean {
  if (key === "Enter") return isPressBlocked(target);

  return key === " " && isPressBlocked(target) && target.closest(fields) === null;
}
