import { getLandingData } from "@/modules/content/server";

import { AboutSection } from "./_about";
import { LatestArticlesSection } from "./_articles";
import { BrandsSection } from "./_brands";
import { CategoriesSection } from "./_categories";
import { FaqSection } from "./_faq";
import { HeroSection } from "./_hero";
import { PortfolioSection } from "./_portfolio";
import { FeaturedProductsSection } from "./_products";
import { QualitySection } from "./_quality";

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
