/**
 * Shared look of a suggestion option (product rows and the see-all option). The active option
 * (virtual focus or pointer hover) swaps its background with no transition. Keyboard focus also
 * draws a 2px accent bar on the inline-start edge, because the background alone is too faint.
 * A row is a list item, not a single-line control, so it takes the card radius. It publishes that
 * radius and its padding, so the thumbnail inside uses `radius-nested`.
 */
export const optionClassName =
  "relative flex cursor-pointer items-center rounded-card [--outer-radius:var(--radius-card)] [--outer-padding:0.25rem] px-2 outline-none data-focused:bg-surface-secondary pointer-fine:data-hovered:bg-surface-secondary before:absolute before:inset-y-2 before:inset-s-0 before:hidden before:w-0.5 before:rounded-full before:bg-accent data-focus-visible:before:block";
