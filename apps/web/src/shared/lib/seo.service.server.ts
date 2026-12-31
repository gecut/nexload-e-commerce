import type { Metadata } from "next";

import type { SeoDocument, SeoEntity, SeoSite } from "@nexload-sdk/seo";

import { toSeoDocument, toSeoSite } from "@nexload-sdk/seo";
import { resolveJsonLd, resolveMetadata } from "@nexload-sdk/seo/next";

import { webEnv } from "./env.constants.server";
import "server-only";

import { BRAND_NAME } from "./labels.constants";
import { webLogger } from "./logging.service.server";
import { brandAssets } from "./site.constants";

type SeoImageInput = { alt: string; url: string } | null;

export type ProductSeoInput = {
  brand: { title: string } | null;
  id: number | string;
  image: SeoImageInput;
  /** Written in the panel; empty means the automatic text. */
  seoDescription?: string | null;
  seoTitle?: string | null;
  slug: string;
  title: string;
  variants: ReadonlyArray<{
    active: boolean;
    sku: string;
    stockQuantity: number;
  }>;
};

export type ArticleSeoInput = {
  author: { displayName: string; id: number | string } | null;
  excerpt: string;
  featuredImage: SeoImageInput;
  id: number | string;
  publishedAt?: string | null;
  seoDescription?: string | null;
  seoTitle?: string | null;
  slug: string;
  title: string;
};

type RecordedKeys = {
  canonical: string;
  openGraphType: "article" | "website";
  title: string;
};

export const seoLogger = webLogger("seo");

/**
 * Site-wide SEO settings. Stage 1 has no CMS `seo-settings` global, so the
 * values mirror the root layout metadata. `allow-all` keeps robots.txt equal
 * to the previous hand-written file (no AI crawler groups). `sameAs` comes from
 * the caller: shared code cannot read the CMS chrome (modules sit above it).
 */
export async function getSeoSite(
  sameAs: readonly string[] = [],
): Promise<SeoSite> {
  return toSeoSite(
    {
      general: { siteName: BRAND_NAME },
      organization: {
        logo: { alt: BRAND_NAME, url: brandAssets.organizationLogo },
        name: BRAND_NAME,
        sameAs: sameAs.map((url) => ({ url })),
      },
      robots: { aiCrawlers: "allow-all" },
    },
    { locale: "fa_IR", url: webEnv.siteUrl },
  );
}

function seoImage(image: SeoImageInput) {
  // Width and height are left out so `openGraph.images` keeps the recorded `{ alt, url }` shape.
  return image ? { alt: image.alt, url: image.url } : null;
}

// These keys keep the pre-SDK output until a metadata change is approved.
function legacyMetadataOverrides(
  metadata: Metadata,
  recorded: RecordedKeys,
): Metadata {
  const result: Metadata = {
    ...metadata,
    alternates: { ...metadata.alternates, canonical: recorded.canonical },
    openGraph: {
      ...metadata.openGraph,
      title: recorded.title,
      type: recorded.openGraphType,
      url: recorded.canonical,
    },
    title: recorded.title,
    twitter: { ...metadata.twitter, title: recorded.title },
  };

  delete result.robots;

  return result;
}

// No `price`: the SDK Offer converts Toman to IRR, and CURRENCY-AND-PRICING.md allows that only at the apps/api payment boundary.
function productEntity(product: ProductSeoInput): SeoEntity | undefined {
  const variant =
    product.variants.find((item) => item.active) ?? product.variants[0];

  if (!variant) return undefined;

  return {
    ...(product.brand ? { brand: { name: product.brand.title } } : {}),
    images: product.image ? [product.image.url] : [],
    inStock: product.variants.some(
      (item) => item.active && item.stockQuantity > 0,
    ),
    kind: "product",
    sku: variant.sku,
  };
}

function productDescription(title: string): string {
  return `${title} در ${BRAND_NAME}؛ مشاهده مدل‌ها، موجودی و قیمت تکی و تعدادی.`;
}

const productPath = (product: ProductSeoInput) => `/shop/${product.slug}`;

function productDocument(product: ProductSeoInput): SeoDocument {
  const path = productPath(product);
  const entity = productEntity(product);

  return toSeoDocument(
    {
      id: product.id,
      meta: {
        description: product.seoDescription || productDescription(product.title),
        image: seoImage(product.image),
        title: product.seoTitle,
      },
      title: product.title,
    },
    entity ? { entity, path } : { path },
  );
}

export function productMetadata(product: ProductSeoInput, site: SeoSite): Metadata {
  return legacyMetadataOverrides(resolveMetadata(productDocument(product), site), {
    canonical: productPath(product),
    openGraphType: "website",
    title: product.seoTitle || product.title,
  });
}

/** The product has its own name here: the title of the panel is for search results only. */
export const productJsonLd = (product: ProductSeoInput, site: SeoSite): string | null => (
  resolveJsonLd(productDocument(product), site, { logger: seoLogger })
);

const articlePath = (article: ArticleSeoInput) => `/blogs/${article.slug}`;

function articleDocument(article: ArticleSeoInput): SeoDocument {
  const path = articlePath(article);
  const entity: SeoEntity | undefined = article.author
    ? {
        author: {
          id: String(article.author.id),
          name: article.author.displayName,
        },
        kind: "article",
      }
    : undefined;

  return toSeoDocument(
    {
      id: article.id,
      meta: {
        description: article.seoDescription || article.excerpt,
        image: seoImage(article.featuredImage),
        title: article.seoTitle,
      },
      publishedAt: article.publishedAt,
      title: article.title,
    },
    entity ? { entity, path } : { path },
  );
}

export function articleMetadata(article: ArticleSeoInput, site: SeoSite): Metadata {
  return legacyMetadataOverrides(resolveMetadata(articleDocument(article), site), {
    canonical: articlePath(article),
    openGraphType: "article",
    title: article.seoTitle || article.title,
  });
}

export const articleJsonLd = (article: ArticleSeoInput, site: SeoSite): string | null => (
  resolveJsonLd(articleDocument(article), site, { logger: seoLogger })
);

export type ContentPageSeoInput = {
  id: number | string;
  path: string;
  seoDescription?: string | null;
  seoTitle?: string | null;
  title: string;
};

// Legal and CMS pages carry no entity, and the site graph is not repeated per page, so only metadata is returned.
export function contentPageMetadata(
  page: ContentPageSeoInput,
  site: SeoSite,
): Metadata {
  const document = toSeoDocument(
    {
      id: page.id,
      meta: { description: page.seoDescription, title: page.seoTitle },
      title: page.title,
    },
    { path: page.path },
  );

  return legacyMetadataOverrides(resolveMetadata(document, site), {
    canonical: page.path,
    openGraphType: "website",
    title: page.seoTitle || page.title,
  });
}
