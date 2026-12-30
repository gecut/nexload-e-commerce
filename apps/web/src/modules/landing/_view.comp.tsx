import { cn } from "@heroui/styles";
import { match } from "ts-pattern";

import { type ContactChannel, primarySupportChannel } from "@/modules/contact-channels";

import type { LandingData } from "./_data.types";

import { AboutSection } from "./_about.comp";
import { LatestArticlesSection } from "./_articles.comp";
import { BannerSection } from "./_banner.comp";
import { BrandsSection } from "./_brands.comp";
import { CategoriesSection } from "./_categories.comp";
import { composeHome, type PlacedHomeSection } from "./_composition.util";
import { FaqSection } from "./_faq.comp";
import { HeroSection } from "./_hero.comp";
import { FeaturedProductsSection } from "./_products.comp";

type LandingViewProps = { contactChannels: ContactChannel[]; landing: LandingData };

type HomeSectionViewProps = LandingViewProps & PlacedHomeSection;

/** One section with its data. The id of each section is its key, so the hero arrow finds it. */
function HomeSectionView({ contactChannels, landing, section, space }: HomeSectionViewProps) {
  return match(section)
    .with({ key: "about", variant: "story" }, () => <AboutSection />)
    .with({ key: "brands", variant: "marquee" }, () => <BrandsSection brands={landing.brands} />)
    .with({ key: "categories" }, ({ variant }) => (
      <CategoriesSection categories={landing.categories} variant={variant} />
    ))
    .with({ key: "products" }, ({ variant }) => (
      <FeaturedProductsSection
        className={cn(space.before && "mt-section", space.after && "mb-section")}
        products={landing.featuredProducts}
        variant={variant}
      />
    ))
    .with({ key: "banner" }, ({ variant }) => (
      <BannerSection image={landing.home.bannerImage} variant={variant} />
    ))
    .with({ key: "articles" }, ({ variant }) => (
      <LatestArticlesSection articles={landing.latestArticles} variant={variant} />
    ))
    .with({ key: "faq", variant: "hub" }, () => (
      <FaqSection
        faqs={landing.faqs}
        supportChannel={primarySupportChannel(contactChannels)}
      />
    ))
    .exhaustive();
}

/** The whole home page from its data: the site and the preview in the panel draw the same. */
export function LandingView({ contactChannels, landing }: LandingViewProps) {
  const { heroTarget, sections } = composeHome(landing);

  return (
    // Without any section, the white curve of the hero would run straight into the one of the footer.
    <div className={cn("flex flex-col", sections.length === 0 && "pb-section")}>
      <HeroSection target={heroTarget} variant={landing.home.heroVariant} />
      {sections.map(({ section, space }) => (
        <HomeSectionView key={section.key} contactChannels={contactChannels} landing={landing} section={section} space={space} />
      ))}
    </div>
  );
}
