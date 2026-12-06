import type { getCatalog, getCatalogFacets, getProduct } from "./storefront.service.server";

export type AwaitedCatalog = Awaited<ReturnType<typeof getCatalog>>;
export type AwaitedProduct = Awaited<ReturnType<typeof getProduct>>;
export type AwaitedCatalogFacets = Awaited<ReturnType<typeof getCatalogFacets>>;
