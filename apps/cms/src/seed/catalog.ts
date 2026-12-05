import type { RequiredDataFromCollectionSlug } from "payload";

import type {
  Category,
  Media,
  Product,
  ProductVariant,
  Tag,
} from "../generated/payload-types";
import type { SeedRuntime } from "./seed-helpers";
import type { SourceBlogPost, SourceProduct } from "./source-data";

import { richTextFromParagraphs } from "./rich-text";
import {
  basisPointsForUnitPrice,
  requiredSeedValue,
  SEED_CONTEXT,
  seedSlug,
  upsert,
  upsertMedia,
} from "./seed-helpers";
import {
  seedAssetFilename,
  seedAssetPath,
  sourceAssetPaths,
} from "./source-data";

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
      // The review aggregates keep their default on create and their counts on a reseed.
      {
        description: richTextFromParagraphs(source.description),
        seoDescription: source.shortDescription.slice(0, 170),
        seoTitle: source.title.slice(0, 70),
        slug: source.slug,
        slugLock: false,
        status: "draft",
        title: source.title,
      } satisfies Omit<RequiredDataFromCollectionSlug<"products">, "ratingSum" | "reviewCount"> as RequiredDataFromCollectionSlug<"products">,
    );
    productsBySlug.set(source.slug, product);

    const variants = await seedProductVariants(runtime, product, source);
    variantsByProductSlug.set(source.slug, variants);

    const parent = requiredMapValue(categoriesByTitle, source.category);
    const child = requiredMapValue(
      categoriesByTitle,
      categoryMapKey(source.category, source.subcategory),
    );

    for (const [sortOrder, category] of [parent, child].entries()) {
      await upsert(
        runtime,
        "product-categories",
        {
          and: [
            { product: { equals: product.id, }, },
            { category: { equals: category.id, }, },
          ],
        },
        { category: category.id, product: product.id, sortOrder, },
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

const categorySlugMap: Record<string, string> = {
  "شال و دستکش": "scarves-and-gloves",
  "کلاه": "hats",
  "پوشاک و اکسسوری": "apparel-and-accessories",
  "ست شال و کلاه": "scarf-and-hat-sets",
  "بافت و زمستانی": "knit-and-winter",
  "کپ و بیسبالی": "caps-and-baseball",
  "اکسسوری و ملزومات": "accessories-and-essentials",
  "فرانسوی و هنری": "beret-and-artistic",
  "سایر": "other",
  "شاپو و فدورا": "fedora-and-trilby",
  "کلاه سطلی (باکت)": "bucket-hats",
  "دستکش زمستانی": "winter-gloves",
  "ساق دست": "arm-warmers",
  "شال گردن": "scarves",
};

const tagSlugMap: Record<string, string> = {
  "اکسسوری و ملزومات": "accessories-and-essentials",
  "الیاف مقاوم": "durable-fibers",
  "بافت اکریلیک": "acrylic-knit",
  "بافت تریپو": "tripo-knit",
  "بافت و زمستانی": "knit-winter",
  "بزرگسال": "adult",
  "بهار": "spring",
  "پاییز": "autumn",
  "پرفروش": "bestsellers",
  "پشم طبیعی": "natural-wool",
  "پشم نرم": "soft-wool",
  "پلی‌استر ضدآب": "waterproof-polyester",
  "تابستان": "summer",
  "تخفیف ویژه": "special-discount",
  "چاپ لوگو": "logo-print",
  "چهارفصل": "four-seasons",
  "زمستان": "winter",
  "ست شال و کلاه": "scarf-and-hat-sets",
  "عمومی": "general",
  "فرانسوی و هنری": "beret-artistic",
  "فوتر کوبیده": "milled-felt",
  "کپ و بیسبالی": "caps-baseball",
  "کتان کج‌راه": "twill-cotton",
  "کیف های ارزان": "affordable-bags",
  "کیف های پرفروش": "bestselling-bags",
  "کیف های کاربردی": "practical-bags",
  "کیف های مناسب اربعین": "pilgrimage-bags",
  "گلدوزی اختصاصی": "custom-embroidery",
  "نخ پنبه": "cotton-yarn",
  "نخ پنبه توکرک": "fleece-lined-cotton",
  "یونی‌سکس": "unisex",
};

async function seedCategories(
  runtime: SeedRuntime,
  products: SourceProduct[],
  mediaByPath: Map<string, Media>,
): Promise<Map<string, Category>> {
  const categories = new Map<string, Category>();
  const parentTitles = [...new Set(products.map((product) => product.category))];

  for (const title of parentTitles) {
    const source = products.find((product) => product.category === title);

    if (!source) throw new Error(`Category source not found: ${title}`);
    const image = requiredMapValue(mediaByPath, requiredSeedValue(source.gallery[0], "a category gallery image").src);
    const slug = categorySlugMap[title] ?? seedSlug(title);
    const category = await upsert(
      runtime,
      "categories",
      { title: { equals: title, }, },
      {
        active: true,
        description: `مجموعه ${title} با مدل‌های منتخب و موجودی قابل سفارش.`,
        image: image.id,
        parent: null,
        seoDescription: `خرید و بررسی مدل‌های ${title} در فروشگاه کلاهت‌باکس.`,
        seoTitle: title.slice(0, 70),
        slug,
        slugLock: false,
        title,
      },
    );
    categories.set(title, category);
  }

  const children = new Map<string, SourceProduct>();

  for (const product of products) {
    children.set(categoryMapKey(product.category, product.subcategory), product);
  }
  for (const [key, source] of children) {
    const parent = requiredMapValue(categories, source.category);
    const parentSlug = categorySlugMap[source.category] ?? "cat";
    const subSlug = categorySlugMap[source.subcategory] ?? seedSlug(source.subcategory);
    const slug = `${parentSlug}-${subSlug}`;
    const image = requiredMapValue(mediaByPath, requiredSeedValue(source.gallery[0], "a category gallery image").src);
    const category = await upsert(
      runtime,
      "categories",
      {
        and: [
          { parent: { equals: parent.id, }, },
          { title: { equals: source.subcategory, }, },
        ],
      },
      {
        active: true,
        description: `مدل‌های ${source.subcategory} از گروه ${source.category}.`,
        image: image.id,
        parent: parent.id,
        seoDescription: `مدل‌های ${source.subcategory} موجود در کلاهت‌باکس.`,
        seoTitle: `${source.subcategory} | کلاهت‌باکس`.slice(0, 70),
        slug,
        slugLock: false,
        title: source.subcategory,
      },
    );
    categories.set(key, category);
  }

  return categories;
}

async function seedTags(
  runtime: SeedRuntime,
  products: SourceProduct[],
): Promise<Map<string, Tag>> {
  const tags = new Map<string, Tag>();
  const titles = [...new Set(products.flatMap(productTagTitles))].sort((a, b) =>
    a.localeCompare(b, "fa"));

  for (const title of titles) {
    const slug = tagSlugMap[title] ?? seedSlug(title);
    const tag = await upsert(
      runtime,
      "tags",
      { title: { equals: title, }, },
      { slug, slugLock: false, title, },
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

function productTagTitles(product: SourceProduct): string[] {
  return [...new Set([
    ...product.tags,
    ...product.audience,
    ...product.seasons,
    ...product.materials,
    ...product.badges,
    ...(product.customizable ? product.customizationMethods : []),
  ])];
}

function categoryMapKey(parent: string, child: string): string {
  return `${parent}::${child}`;
}

function requiredMapValue<Key, Value>(map: Map<Key, Value>, key: Key): Value {
  const value = map.get(key);

  if (!value) throw new Error(`Seed dependency was not found: ${String(key)}`);

  return value;
}
