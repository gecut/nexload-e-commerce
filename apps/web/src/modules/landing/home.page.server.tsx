import { primarySupportChannel } from "@/modules/contact-channels";
import { getLandingData } from "@/modules/content/server";

import { AboutSection } from "./_about.comp";
import { LatestArticlesSection } from "./_articles.comp";
import { BrandsSection } from "./_brands.comp";
import { CategoriesSection } from "./_categories.comp";
import { CustomOrderBand } from "./_custom-order-band.comp";
import { FaqSection } from "./_faq.comp";
import { HeroSection } from "./_hero.comp";
import { PortfolioSection } from "./_portfolio.comp";
import { FeaturedProductsSection } from "./_products.comp";

// The portfolio stays hidden until the landing admin global owns section visibility (REMEDIATION-BACKLOG CAT-7, LND-4).
const portfolioEnabled: boolean = false;

export async function LandingPage() {
  const landing = await getLandingData();

  return (
    <div className="flex flex-col">
      <HeroSection />
      <AboutSection />
      <BrandsSection />
      <CategoriesSection categories={landing.categories} />
      <FeaturedProductsSection products={landing.featuredProducts} />
      {/* Right after the products: a visitor who found nothing ready-made thinks of making one. */}
      <CustomOrderBand />
      {portfolioEnabled && <PortfolioSection />}
      <LatestArticlesSection articles={landing.latestArticles} />
      <FaqSection
        faqs={landing.faqs}
        supportChannel={primarySupportChannel(landing.contactChannels)}
      />
    </div>
  );
}
