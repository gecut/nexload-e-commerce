import { AboutSection } from "./_about";
import { LatestArticlesSection } from "./_articles";
import { BrandsSection } from "./_brands";
import { CategoriesSection } from "./_categories";
import { FaqSection } from "./_faq";
import { HeroSection } from "./_hero";
import { PortfolioSection } from "./_portfolio";
import { FeaturedProductsSection } from "./_products";
import { QualitySection } from "./_quality";

import { getLandingData } from "@/modules/content/server";

const discoveryEnabled = false;

export async function LandingPage() {
  const landing = await getLandingData();

  return (
    <div className="flex flex-col">
      <HeroSection />
      <div className="site-container">
        <AboutSection />
      </div>
      <QualitySection />
      <div className="site-container">
        <BrandsSection />
      </div>
      {discoveryEnabled && (
        <>
          <CategoriesSection categories={landing.categories} />
          <PortfolioSection />
        </>
      )}
      <FeaturedProductsSection products={landing.featuredProducts} />
      <LatestArticlesSection articles={landing.latestArticles} />
      <FaqSection faqs={landing.faqs} />
    </div>
  );
}
