/**
 * The top of the footer: the hero's arc turned over (owner decision 2026-12-08). The page white
 * dips into the blue, so the blue stands higher at both edges and lowest in the middle. Like the
 * hero's curve, the SVG stretches only in width, so the arc flattens on wide screens but never
 * looks pinched.
 */
export function FooterCurve() {
  return (
    <div aria-hidden="true" className="relative h-12 shrink-0 md:h-20">
      <svg
        // The white starts a little above the box (overflow-visible), so sub-pixel rounding never
        // leaves a sliver of blue along the top edge.
        className="fill-background absolute inset-0 size-full overflow-visible"
        preserveAspectRatio="none"
        viewBox="0 0 1440 80"
      >
        <path d="M0-4v26c300 44 540 58 720 58c260 0 520-24 720-66V-4Z" />
      </svg>
    </div>
  );
}
