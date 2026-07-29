import { cmsOperations } from "@repo/contracts/cms";

import { catalogHandlers } from "../catalog/catalog.operations";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

type ContentHandlers = CMSOperationHandlers<typeof cmsOperations>["content"];

export const contentHandlers: ContentHandlers = {
  async getLanding({ req, }) {
    const [navigation, settings, featuredProducts] = await Promise.all([
      req.payload.findGlobal({
        depth: 0,
        overrideAccess: false,
        req,
        slug: "navigation",
      }),
      req.payload.findGlobal({
        depth: 0,
        overrideAccess: false,
        req,
        slug: "store-settings",
      }),
      catalogHandlers.listStorefrontProducts({
        errors: {},
        input: {
          page: 1,
          pageSize: 8,
          sort: "newest",
          tags: [],
        },
        operation: {
          definition: cmsOperations.catalog.listStorefrontProducts,
          name: "catalog.listStorefrontProducts",
          path: "/commerce/catalog/listStorefrontProducts",
        },
        req,
      })
    ]);

    return {
      featuredProducts: featuredProducts.items,
      navigation: (navigation.items ?? []).map((item) => ({
        label: item.label,
        newTab: item.newTab ?? false,
        url: item.url,
      })),
      storeName: settings.storeName,
    };
  },

  async getPage({ errors, input, req, }) {
    const result = await req.payload.find({
      collection: "pages",
      depth: 0,
      limit: 1,
      overrideAccess: false,
      req,
      where: {
        and: [
          { slug: { equals: input.slug, }, },
          { _status: { equals: "published", }, }
        ],
      },
    });
    const page = result.docs[0];
    if (!page) throw errors.NOT_FOUND();

    return {
      content: page.content,
      slug: page.slug,
      title: page.title,
    };
  },
};
