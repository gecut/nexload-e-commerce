import { HeroContent } from "./_hero-content.comp";
import { HeroCurve } from "./_hero-curve.comp";
import { HeroHats } from "./_hero-hats.comp";

/**
 * The home hero: full accent blue, at least 80svh on a phone and 90svh from lg, centred copy with a hat floating in on each
 * side, ending in a white curve with an arrow to the rest of the page. The copy is centred in the
 * space between the header clearance and the curve. Below lg the hero is shorter, so the copy sits
 * close above the hats, and its bottom padding keeps a band free above the curve where the larger
 * hats float, so they never cover the headline; from lg the hats move
 * beside it, one on each side.
 */
export function HeroSection() {
  return (
    <section
      className="bg-accent text-accent-foreground landing-hero-min-height focus-on-accent relative isolate flex flex-col overflow-hidden"
      data-landing-hero=""
    >
      <HeroHats />

      <div className="site-container pt-header-clear lg:pb-section relative z-10 flex flex-1 flex-col justify-center pb-56">
        <HeroContent />
      </div>

      <HeroCurve />
    </section>
  );
}
