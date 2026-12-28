import { ArrowDown } from "@solar-icons/react-perf/category/arrows/Linear";

export type HeroCurveProps = {
  /** The id of the section the arrow leads to; null draws no arrow. */
  target: null | string;
};

/**
 * The foot of the hero: one soft, asymmetric arc of page white (a horizon), and on its apex a white
 * circle with an accent arrow that links to the first section below. The SVG stretches only in width
 * (its height is fixed by the wrapper), so the arc flattens on wide screens but its apex never
 * looks pinched. The apex sits at the centre, so the arrow centres on it in either direction.
 */
export function HeroCurve({ target }: HeroCurveProps) {
  return (
    <div className="relative z-10 h-12 shrink-0 md:h-20">
      <svg
        aria-hidden="true"
        className="fill-background absolute inset-0 size-full"
        preserveAspectRatio="none"
        viewBox="0 0 1440 80"
      >
        <path d="M0 80V58C300 14 540 0 720 0c260 0 520 24 720 66v14Z" />
      </svg>

      {/* Half over the blue, half over the white: the very end of the hero. */}
      {/* flat-exception: focus ring. The accent indicator shows on the white half, the white one on the blue half. */}
      {target === null ? null : (
        <div className="pointer-events-none absolute inset-x-0 top-0 flex -translate-y-1/2 justify-center">
          <a
            aria-label="ادامه صفحه"
            className="bg-background text-accent pointer-events-auto grid size-14 place-items-center rounded-soft-lg transition-transform duration-fast ease-standard focus-visible:ring-2 focus-visible:ring-accent active:scale-97"
            href={`#${target}`}
          >
            <ArrowDown aria-hidden="true" className="size-6 motion-safe:animate-hero-arrow-nudge" />
          </a>
        </div>
      )}
    </div>
  );
}
