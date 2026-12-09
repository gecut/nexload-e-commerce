import type {
  Category,
  Media,
  Product,
  ProductVariant,
  Tag,
} from "@/generated/payload-types";

import { EMPTY_REVIEW_AGGREGATES } from "@/modules/reviews";

import type { SeedRuntime } from "./seed-helpers";
import type { SourceBlogPost, SourceProduct } from "./source-data";

import { seedCategoryKeys, seedCategoryTree } from "./category-tree";
import { richTextFromParagraphs } from "./rich-text";
import {
  basisPointsForUnitPrice,
  requiredSeedValue,
  SEED_CONTEXT,
  upsert,
  upsertMedia,
} from "./seed-helpers";
import {
  seedAssetFilename,
  seedAssetPath,
  sourceAssetPaths,
} from "./source-data";
import { productTagTitles, seedTagSlug, tagGroupBySlug } from "./tag-groups";

export type SeedCatalog = {
  categoriesByTitle: Map<string, Category>
  mediaByPath: Map<string, Media>
  productsBySlug: Map<string, Product>
  variantsByProductSlug: Map<string, ProductVariant[]>
};

export async function seedCatalog(
  runtime: SeedRuntime,
  products: SourceProduct[],
  posts: SourceBlogPost[],
): Promise<SeedCatalog> {
  const mediaByPath = await seedMedia(runtime, products, posts);
  const categoriesByTitle = await seedCategories(runtime, products, mediaByPath);
  const tagsByTitle = await seedTags(runtime, products);
  const productsBySlug = new Map<string, Product>();
  const variantsByProductSlug = new Map<string, ProductVariant[]>();

  for (const source of products) {
    const product = await upsert(
      runtime,
      "products",
      {
        or: [
          { slug: { equals: source.slug, }, },
          { title: { equals: source.title, }, },
        ],
      },
      {
        description: richTextFromParagraphs(source.description),
        seoDescription: source.shortDescription.slice(0, 170),
        seoTitle: source.title.slice(0, 70),
        slug: source.slug,
        slugLock: false,
        status: "draft",
        title: source.title,
      },
      // The aggregates start empty on create and keep their counts on a reseed.
      EMPTY_REVIEW_AGGREGATES,
    );
    productsBySlug.set(source.slug, product);

    const variants = await seedProductVariants(runtime, product, source);
    variantsByProductSlug.set(source.slug, variants);

    const categoryIds = seedCategoryKeys(source).map((key) => requiredMapValue(categoriesByTitle, key).id);

    // A reseed drops links to categories that left the tree, so a product never stays filed
    // under a retired category.
    await runtime.payload.delete({
      collection: "product-categories",
      context: SEED_CONTEXT,
      overrideAccess: true,
      where: {
        and: [
          { product: { equals: product.id, }, },
          ...(categoryIds.length > 0 ? [{ category: { not_in: categoryIds, }, },] : []),
        ],
      },
    });
    for (const [sortOrder, categoryId] of categoryIds.entries()) {
      await upsert(
        runtime,
        "product-categories",
        {
          and: [
            { product: { equals: product.id, }, },
            { category: { equals: categoryId, }, },
          ],
        },
        { category: categoryId, product: product.id, sortOrder, },
      );
    }

    for (const tagTitle of productTagTitles(source)) {
      const tag = requiredMapValue(tagsByTitle, tagTitle);
      await upsert(
        runtime,
        "product-tags",
        {
          and: [
            { product: { equals: product.id, }, },
            { tag: { equals: tag.id, }, },
          ],
        },
        { product: product.id, tag: tag.id, },
      );
    }

    for (const [sortOrder, image] of source.gallery.entries()) {
      const media = requiredMapValue(mediaByPath, image.src);
      await upsert(
        runtime,
        "product-media",
        {
          and: [
            { product: { equals: product.id, }, },
            { media: { equals: media.id, }, },
          ],
        },
        {
          isPrimary: sortOrder === 0,
          media: media.id,
          product: product.id,
          sortOrder,
        },
      );
    }

    await runtime.payload.update({
      collection: "products",
      context: SEED_CONTEXT,
      data: {
        slug: source.slug,
        slugLock: false,
        status: "published",
      },
      id: product.id,
      overrideAccess: true,
      user: runtime.admin,
    });
  }

  return {
    categoriesByTitle,
    mediaByPath,
    productsBySlug,
    variantsByProductSlug,
  };
}

async function seedMedia(
  runtime: SeedRuntime,
  products: SourceProduct[],
  posts: SourceBlogPost[],
): Promise<Map<string, Media>> {
  const mediaByPath = new Map<string, Media>();

  for (const [publicPath, alt] of sourceAssetPaths(products, posts)) {
    const media = await upsertMedia(runtime, {
      alt,
      caption: "تصویر نمونه کلاهت‌باکس",
      filename: seedAssetFilename(publicPath),
      filePath: seedAssetPath(publicPath),
    });
    mediaByPath.set(publicPath, media);
  }

  return mediaByPath;
}

async function seedCategories(
  runtime: SeedRuntime,
  products: SourceProduct[],
  mediaByPath: Map<string, Media>,
): Promise<Map<string, Category>> {
  const categories = new Map<string, Category>();

  for (const node of seedCategoryTree) {
    const parent = node.parentKey ? requiredMapValue(categories, node.parentKey) : null;
    // The first product filed under the node lends its photo; an empty node borrows its parent's.
    const source = products.find((product) => seedCategoryKeys(product).includes(node.key));
    const imageId = source
      ? requiredMapValue(mediaByPath, requiredSeedValue(source.gallery[0], "a category gallery image").src).id
      : relationIdOrNull(parent?.image);
    const category = await upsert(
      runtime,
      "categories",
      { slug: { equals: node.slug, }, },
      {
        active: true,
        description: parent
          ? `مدل‌های ${node.title} از گروه ${parent.title}.`
          : `مجموعه ${node.title} با مدل‌های منتخب و موجودی قابل سفارش.`,
        image: imageId,
        parent: parent?.id ?? null,
        seoDescription: `خرید و بررسی مدل‌های ${node.title} در فروشگاه کلاهت‌باکس.`,
        seoTitle: `${node.title} | کلاهت‌باکس`.slice(0, 70),
        showOnHome: node.showOnHome,
        slug: node.slug,
        slugLock: false,
        sortOrder: node.sortOrder,
        title: node.title,
      },
    );
    categories.set(node.key, category);
  }

  // Categories from an earlier tree are switched off, not deleted: the collection forbids delete.
  await runtime.payload.update({
    collection: "categories",
    context: SEED_CONTEXT,
    data: { active: false, showOnHome: false, },
    overrideAccess: true,
    user: runtime.admin,
    where: { id: { not_in: [...categories.values()].map((category) => category.id), }, },
  });

  return categories;
}

function relationIdOrNull(value: Category["image"] | undefined): null | number {
  if (value == null) return null;

  return typeof value === "number" ? value : value.id;
}

async function seedTags(
  runtime: SeedRuntime,
  products: SourceProduct[],
): Promise<Map<string, Tag>> {
  const tags = new Map<string, Tag>();
  const titles = [...new Set(products.flatMap(productTagTitles))].sort((a, b) =>
    a.localeCompare(b, "fa"));

  for (const title of titles) {
    const slug = seedTagSlug(title);
    const tag = await upsert(
      runtime,
      "tags",
      { title: { equals: title, }, },
      { group: tagGroupBySlug[slug] ?? "other", slug, slugLock: false, title, },
    );
    tags.set(title, tag);
  }

  return tags;
}

async function seedProductVariants(
  runtime: SeedRuntime,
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
    const title = size === undefined
      ? color
      : `${color} / سایز ${String(size)}`;
    const variant = await upsert(
      runtime,
      "product-variants",
      { sku: { equals: sku, }, },
      {
        active: true,
        compareAtPrice: source.compareAtPrice ?? null,
        price: source.basePrice,
        pricingTiers,
        product: product.id,
        sku,
        stockQuantity: Math.floor(source.stock / count) + (index === 0 ? source.stock % count : 0),
        title,
      },
    );
    variants.push(variant);
  }

  return variants;
}

function requiredMapValue<Key, Value>(map: Map<Key, Value>, key: Key): Value {
  const value = map.get(key);

  if (!value) throw new Error(`Seed dependency was not found: ${String(key)}`);

  return value;
}
