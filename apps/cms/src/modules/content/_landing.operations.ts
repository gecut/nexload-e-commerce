import type { PayloadRequest } from "payload";

import { cmsOperations } from "@repo/contracts/cms";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import { catalogHandlers } from "@/modules/catalog";
import { cmsEnv } from "@/shared/lib";

import { listPublishedArticles } from "./_article-listing.service";
import { readHomeBrands } from "./_home-brands.service";
import { readHomePage } from "./_home-page.service";
import { isPreviewToken } from "./_preview-token.service";

type GetLanding = CMSOperationHandlers<typeof cmsOperations>["content"]["getLanding"];

function newestProducts(req: PayloadRequest) {
  return catalogHandlers.listStorefrontProducts({
    errors: {},
    input: { brands: [], inStock: false, onSale: false, page: 1, pageSize: 8, sort: "newest", tags: [] },
    operation: {
      definition: cmsOperations.catalog.listStorefrontProducts,
      name: "catalog.listStorefrontProducts",
      path: "/commerce/catalog/listStorefrontProducts",
    },
    req,
  });
}

/** What the filters of the shop offer, and the brands of the home page: brands with a published product and a logo. */
async function facetsWithBrands(req: PayloadRequest) {
  const facets = await catalogHandlers.listStorefrontFacets({
    errors: {},
    input: {},
    operation: {
      definition: cmsOperations.catalog.listStorefrontFacets,
      name: "catalog.listStorefrontFacets",
      path: "/commerce/catalog/listStorefrontFacets",
    },
    req,
  });

  return { brands: await readHomeBrands(req, facets.brands.map(({ slug }) => slug)), categories: facets.categories };
}

/** The content of the home page; what stands around it comes with `getSiteChrome`. With a valid `previewToken` only the page itself is the draft; the rest is as on the site. */
export const getLanding: GetLanding = async ({ errors, input, req }) => {
  const { previewToken: token } = input;

  // Before any read, so a bad token learns nothing.
  if (token !== undefined && !isPreviewToken({ now: Date.now(), secret: cmsEnv.payloadSecret, token })) {
    throw errors.FORBIDDEN();
  }
  const [home, products, articles, { brands, categories }, faqs] = await Promise.all([
    readHomePage(req, { isPreview: token !== undefined }),
    newestProducts(req),
    listPublishedArticles(req, { page: 1, pageSize: 6 }),
    facetsWithBrands(req),
    req.payload.find({
      collection: "faqs",
      depth: 0,
      limit: 20,
      overrideAccess: false,
      req,
      sort: "sortOrder",
      where: { published: { equals: true } },
    }),
  ]);

  return {
    brands,
    categories: categories.filter((category) => category.showOnHome),
    faqs: faqs.docs.map(({ answer, category, id, question }) => ({ answer, category, id, question })),
    featuredProducts: products.items,
    home,
    latestArticles: articles.items,
  };
};
