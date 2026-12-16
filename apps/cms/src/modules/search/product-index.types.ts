import type { StorefrontFacets } from "@repo/contracts/cms";

import type { ProductSearchDocument } from "./product-document.mapper";

export type ProductSearchRequest = {
  text: string;
  filter: string[];
  sort: string[];
  page: number;
  pageSize: number;
};

export type ProductSearchResult = {
  ids: number[];
  totalHits: number;
  facets: StorefrontFacets;
};

export interface ProductIndexPort {
  upsert(documents: ProductSearchDocument[]): Promise<void>;
  remove(ids: number[]): Promise<void>;
  replaceAll(documents: AsyncIterable<ProductSearchDocument[]>): Promise<void>;
  settingsDrifted(): Promise<boolean>;
  search(request: ProductSearchRequest, signal: AbortSignal): Promise<ProductSearchResult>;
}
