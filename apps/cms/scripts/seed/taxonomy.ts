import type { Category, Media, Tag } from "@/generated/payload-types";

import type { SeedRuntime } from "./seed-helpers";
import type { SourceBlogPost, SourceProduct } from "./source-data";

import { seedCategoryTree } from "./category-tree";
import { requiredMapValue, requiredSeedValue, upsert, upsertMedia } from "./seed-helpers";
import { seedAssetFilename, seedAssetPath, sourceAssetPaths } from "./source-data";
import { productTagTitles, seedTagSlug, tagGroupBySlug } from "./tag-groups";

export async function seedMedia(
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

export async function seedCategories(
  runtime: SeedRuntime,
  products: SourceProduct[],
  mediaByPath: Map<string, Media>,
): Promise<Map<string, Category>> {
  const categories = new Map<string, Category>();

  for (const node of seedCategoryTree) {
    const parent = node.parentKey ? requiredMapValue(categories, node.parentKey) : null;
    const source = requiredSeedValue(products.find(({ slug }) => slug === node.photoOf), `the photo product of ${node.key}`);
    const photo = requiredMapValue(mediaByPath, requiredSeedValue(source.gallery[0], "a category gallery image").src);
    const category = await upsert(
      runtime,
      "categories",
      { slug: { equals: node.slug, }, },
      {
        description: parent
          ? `مدل‌های ${node.title} از گروه ${parent.title}.`
          : `مجموعه ${node.title} با مدل‌های منتخب و موجودی قابل سفارش.`,
        image: photo.id,
        parent: parent?.id ?? null,
        seoDescription: `خرید و بررسی مدل‌های ${node.title} در فروشگاه کلاهت‌باکس.`,
        // The site adds its own name after the title.
        seoTitle: node.title,
        slug: node.slug,
        slugLock: false,
        sortOrder: node.sortOrder,
        title: node.title,
      },
      { active: true, showOnHome: node.showOnHome, },
    );
    categories.set(node.key, category);
  }

  return categories;
}

export async function seedTags(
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
