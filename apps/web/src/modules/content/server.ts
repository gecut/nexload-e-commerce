import "server-only";

export {
  getArticle,
  getArticles,
  getContentPage,
  getLandingData,
  getLegalPage,
  getSiteChrome,
  type SiteChrome,
} from "./content.server";
export { createLegalRoute } from "./legal-route.server";
