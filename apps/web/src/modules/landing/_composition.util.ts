import { match, P } from "ts-pattern";

import type { LandingData } from "./_data.types";

export type HomeSection = LandingData["home"]["sections"][number];

export type PlacedHomeSection = {
  section: HomeSection;
  /** White space that the section needs because of its neighbour, on top of its own outer space. */
  space: { after: boolean; before: boolean };
};

export type HomeComposition = {
  /** The section the hero arrow leads to: the first one that is drawn, or null without any. */
  heroTarget: HomeSection["key"] | null;
  sections: PlacedHomeSection[];
};

/** Two logos do not make a moving row. */
const minimumBrandCount = 3;

/** Whether the section has enough to show. The sections of our own texts and pictures always have. */
function hasContent({ key }: HomeSection, landing: LandingData): boolean {
  return match(key)
    .with("brands", () => landing.brands.length >= minimumBrandCount)
    .with("categories", () => landing.categories.length > 0)
    .with("products", () => landing.featuredProducts.length > 0)
    .with("articles", () => landing.latestArticles.length > 0)
    .with("faq", () => landing.faqs.length > 0)
    .with(P.union("about", "custom-order", "banner", "portfolio"), () => true)
    .exhaustive();
}

/** Whether the section colours the whole width of the page, so its colour touches its neighbours. */
function isFullWidthBand(section: HomeSection): boolean {
  return section.key === "products" && section.variant === "band";
}

/**
 * What the home page draws, in the order of staff. The rules that depend on a neighbour live here:
 * a section without content is not a neighbour, the hero arrow leads to the first section that is
 * drawn, and a full-width blue band never touches the curve of the blue hero or of the blue footer.
 */
export function composeHome(landing: LandingData): HomeComposition {
  const drawn = landing.home.sections.filter((section) => hasContent(section, landing));

  return {
    heroTarget: drawn[0]?.key ?? null,
    sections: drawn.map((section, index) => ({
      section,
      space: {
        after: isFullWidthBand(section) && index === drawn.length - 1,
        before: isFullWidthBand(section) && index === 0,
      },
    })),
  };
}
