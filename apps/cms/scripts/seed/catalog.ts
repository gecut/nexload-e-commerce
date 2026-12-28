import type { PayloadRequest } from "payload";

import type { Brand, Category, Media, Product, ProductVariant, Tag } from "@/generated/payload-types";

import { EMPTY_REVIEW_AGGREGATES } from "@/modules/reviews";

import type { SeedClock } from "./seed-clock";
import type { SeedRuntime } from "./seed-helpers";
import type { SourceBlogPost, SourceProduct } from "./source-data";

import { seedBrandRows } from "./brands";
import { seedCategoryKeys } from "./category-tree";
import { richTextFromParagraphs } from "./rich-text";
import {
  basisPointsForUnitPrice,
  daysBefore,
  inSeedTransaction,
  requiredMapValue,
  requiredSeedValue,
  SEED_CONTEXT,
  upsert,
} from "./seed-helpers";
import { productTagTitles } from "./tag-groups";
import { seedCategories, seedMedia, seedTags } from "./taxonomy";

export type SeedCatalog = {
  categoriesByTitle: Map<string, Category>
  mediaByPath: Map<string, Media>
  productsBySlug: Map<string, Product>
  variantsByProductSlug: Map<string, ProductVariant[]>
};

type ProductLinks = Pick<SeedCatalog, "categoriesByTitle" | "mediaByPath"> & {
  brandByProductSlug: Map<string, Brand>
  tagsByTitle: Map<string, Tag>
};

const NEW_PRODUCTS = 4;

/** How many days before the run a product was added: the first few are new, the others were there before the oldest order. */
export function productAgeDays(index: number): number {
  return index < NEW_PRODUCTS ? 2 + index * 4 : 80 + index * 2;
}

/**
 * Brands, categories, tags and products. A later run brings the texts, prices and links of these products back to the
 * source and touches no other product. What the staff switch or count (status, stock, active, on the home page) and
 * what the shop counts (reviews, sales) is written only when the row is created.
 */
export async function seedCatalog(
  runtime: SeedRuntime,
  clock: SeedClock,
  products: SourceProduct[],
  posts: SourceBlogPost[],
): Promise<SeedCatalog> {
  const mediaByPath = await seedMedia(runtime, products, posts);
  const categoriesByTitle = await seedCategories(runtime, products, mediaByPath);
  const tagsByTitle = await seedTags(runtime, products);
  const brandByProductSlug = await seedBrandRows(runtime);
  const links = { brandByProductSlug, categoriesByTitle, mediaByPath, tagsByTitle, };
  const productsBySlug = new Map<string, Product>();
  const variantsByProductSlug = new Map<string, ProductVariant[]>();

  for (const [index, source] of products.entries()) {
    clock.moveTo(daysBefore(runtime.now, productAgeDays(index)));
    const { product, variants } = await inSeedTransaction(runtime, (req) => seedProduct(runtime, req, source, links));

    productsBySlug.set(source.slug, product);
    variantsByProductSlug.set(source.slug, variants);
  }
  clock.moveTo(runtime.now);

  return { categoriesByTitle, mediaByPath, productsBySlug, variantsByProductSlug, };
}

async function seedProduct(
  runtime: SeedRuntime,
  req: PayloadRequest,
  source: SourceProduct,
  links: ProductLinks,
): Promise<{ product: Product; variants: ProductVariant[] }> {
  const where = { slug: { equals: source.slug, }, };
  const isNew = (await runtime.payload.count({ collection: "products", overrideAccess: true, req, where, })).totalDocs === 0;
  const product = await upsert(
    runtime,
    "products",
    where,
    {
      brand: links.brandByProductSlug.get(source.slug)?.id ?? null,
      description: richTextFromParagraphs(source.description),
      seoDescription: source.shortDescription.slice(0, 170).trimEnd(),
      seoTitle: source.title.slice(0, 70).trimEnd(),
      slug: source.slug,
      slugLock: false,
      title: source.title,
    },
    { ...EMPTY_REVIEW_AGGREGATES, salesScore: 0, status: "draft", },
    req,
  );
  const variants = await seedProductVariants(runtime, req, product, source);

  await seedProductLinks(runtime, req, product, source, links);
  if (!isNew) return { product, variants, };

  // A product can only be published when it has a variant and a category.
  const published = await runtime.payload.update({
    collection: "products",
    context: SEED_CONTEXT,
    data: { status: "published", },
    id: product.id,
    overrideAccess: true,
    req,
    user: runtime.admin,
  });

  return { product: published, variants, };
}

async function seedProductLinks(
  runtime: SeedRuntime,
  req: PayloadRequest,
  product: Product,
  source: SourceProduct,
  { categoriesByTitle, mediaByPath, tagsByTitle }: ProductLinks,
): Promise<void> {
  for (const [sortOrder, key] of seedCategoryKeys(source).entries()) {
    const category = requiredMapValue(categoriesByTitle, key).id;

    await upsert(
      runtime,
      "product-categories",
      { and: [{ product: { equals: product.id, }, }, { category: { equals: category, }, }], },
      { category, product: product.id, },
      { sortOrder, },
      req,
    );
  }
  for (const title of productTagTitles(source)) {
    const tag = requiredMapValue(tagsByTitle, title).id;

    await upsert(
      runtime,
      "product-tags",
      { and: [{ product: { equals: product.id, }, }, { tag: { equals: tag, }, }], },
      { product: product.id, tag, },
      {},
      req,
    );
  }
  for (const [sortOrder, image] of source.gallery.entries()) {
    const media = requiredMapValue(mediaByPath, image.src).id;

    await upsert(
      runtime,
      "product-media",
      { and: [{ product: { equals: product.id, }, }, { media: { equals: media, }, }], },
      { media, product: product.id, },
      { isPrimary: sortOrder === 0, sortOrder, },
      req,
    );
  }
}

async function seedProductVariants(
  runtime: SeedRuntime,
  req: PayloadRequest,
  product: Product,
  source: SourceProduct,
): Promise<ProductVariant[]> {
  const variants: ProductVariant[] = [];
  const count = Math.min(3, Math.max(source.colors.length, source.sizes.length, 1));
  const pricingTiers = source.wholesaleTiers.map((tier) => ({
    discountBasisPoints: basisPointsForUnitPrice(source.basePrice, tier.unitPrice),
    minimumQuantity: tier.minQuantity,
  }));

  for (let index = 0; index < count; index += 1) {
    const color = requiredSeedValue(source.colors[index % source.colors.length], "a variant color");
    const size = source.sizes[index % Math.max(source.sizes.length, 1)];
    const sku = index === 0
      ? source.sku
      : `${source.sku}-${String(index + 1).padStart(2, "0")}`;
    // One size for everybody says nothing to the customer.
    const title = size === undefined || size === "Free Size"
      ? color
      : `${color} / سایز ${String(size)}`;
    const variant = await upsert(
      runtime,
      "product-variants",
      { sku: { equals: sku, }, },
      { price: source.basePrice, pricingTiers, product: product.id, sku, title, },
      {
        active: true,
        stockQuantity: Math.floor(source.stock / count) + (index === 0 ? source.stock % count : 0),
      },
      req,
    );
    variants.push(variant);
  }

  return variants;
}
