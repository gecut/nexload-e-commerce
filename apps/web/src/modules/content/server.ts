import "server-only";

export { fallbackSiteChrome } from "./_site-chrome-fallback";
export {
  getArticle,
  getArticleCategories,
  getArticles,
  getContentPage,
  getLandingData,
  getLegalPage,
  getSiteChrome,
  type SiteChrome,
} from "./content.server";
export { createLegalRoute } from "./legal-route.server";
