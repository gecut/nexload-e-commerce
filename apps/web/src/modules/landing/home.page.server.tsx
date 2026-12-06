import { getLandingData } from "@/modules/content/server";

import { AboutSection } from "./_about.comp";
import { LatestArticlesSection } from "./_articles.comp";
import { BrandsSection } from "./_brands.comp";
import { CategoriesSection } from "./_categories.comp";
import { FaqSection } from "./_faq.comp";
import { HeroSection } from "./_hero.comp";
import { PortfolioSection } from "./_portfolio.comp";
import { FeaturedProductsSection } from "./_products.comp";
import { QualitySection } from "./_quality.comp";

const discoveryEnabled: boolean = false;

export async function LandingPage() {
  const landing = await getLandingData();

  return (
    <div className="flex flex-col">
      <HeroSection />
      <AboutSection />
      <QualitySection />
      <BrandsSection />
      {discoveryEnabled && (
        <>
          <CategoriesSection categories={landing.categories} />
          <PortfolioSection />
        </>
      )}
      <FeaturedProductsSection products={landing.featuredProducts} />
      <LatestArticlesSection articles={landing.latestArticles} />
      <FaqSection
        faqs={landing.faqs}
        supportEmail={landing.supportEmail}
        supportPhone={landing.supportPhone}
      />
    </div>
  );
}
