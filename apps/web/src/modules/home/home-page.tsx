import { HomeCommerceSections } from "./home-commerce-sections";
import { HomeDiscoverySections } from "./home-discovery-sections";
import { HomeHeroSection } from "./home-hero-section";
import { HomeStorySections } from "./home-story-sections";

import { getLandingData } from "@/modules/content/server";

export async function HomePage() {
  const landing = await getLandingData();

  return (
    <div className="flex flex-col">
      <HomeHeroSection />
      <HomeStorySections />
      <HomeDiscoverySections categories={landing.categories} />
      <HomeCommerceSections
        articles={landing.latestArticles}
        faqs={landing.faqs}
        products={landing.featuredProducts}
      />
    </div>
  );
}
