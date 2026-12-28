import { cn } from "@heroui/styles";
import { match } from "ts-pattern";

import type { LandingData } from "./_data.types";

import { HeroContent } from "./_hero-content.comp";
import { HeroCurve } from "./_hero-curve.comp";
import { HeroCutouts } from "./_hero-cutouts.comp";

export type HeroSectionProps = {
  /** The id of the first section below the hero, for the arrow; null draws no arrow. */
  target: null | string;
  variant: HeroVariant;
};

type HeroVariant = LandingData["home"]["heroVariant"];

type HeroGeometry = { copy: string; section: string };

function heroGeometry(variant: HeroVariant): HeroGeometry {
  return match(variant)
    .with("full", () => ({ copy: "lg:pb-section pb-56", section: "landing-hero-min-height" }))
    .with("compact", () => ({ copy: "lg:pb-section pb-36", section: "" }))
    .exhaustive();
}

/**
 * The home hero: full accent blue, at least 80svh on a phone and 90svh from lg, centred copy with a cutout floating in on each
 * side, ending in a white curve with an arrow to the rest of the page. The copy is centred in the
 * space between the header clearance and the curve. Below lg the hero is shorter, so the copy sits
 * close above the cutouts, and its bottom padding keeps a band free above the curve where the larger
 * cutouts float, so they never cover the headline; from lg the cutouts move
 * beside it, one on each side.
 * `compact` is the same hero without a height of its own: smaller cutouts need a lower band, so the
 * copy sets the height and the first section shows on the first screen.
 */
export function HeroSection({ target, variant }: HeroSectionProps) {
  const geometry = heroGeometry(variant);

  return (
    <section
      className={cn(
        "bg-accent text-accent-foreground focus-on-accent relative isolate flex flex-col overflow-hidden",
        geometry.section,
      )}
      data-landing-hero=""
    >
      <HeroCutouts variant={variant} />

      <div
        className={cn(
          "site-container pt-header-clear relative z-10 flex flex-1 flex-col justify-center",
          geometry.copy,
        )}
      >
        <HeroContent variant={variant} />
      </div>

      <HeroCurve target={target} />
    </section>
  );
}
