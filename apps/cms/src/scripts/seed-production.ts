import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { PayloadSDK } from "@payloadcms/sdk";
import { configureServiceLogger, createServiceLogger, safeUrlOrigin } from "@repo/observability";

import { richTextFromBlogBlocks, richTextFromParagraphs } from "../seed/rich-text";
import { basisPointsForUnitPrice, seedSlug } from "../seed/seed-helpers";
import {
  loadSourceData,
  seedAssetFilename,
  seedAssetPath,
  sourceAssetPaths,
  type SourceBlogPost,
  type SourceProduct,
} from "../seed/source-data";

configureServiceLogger("cms-cli");
const logger = createServiceLogger("cms-cli", "seed-production");

if (!process.env.CMS_BASE_URL) {
  logger.warn(
    { event: "cms.seed.config.fallback-used", setting: "CMS_BASE_URL" },
    "Config fallback used"
  );
}
if (!process.env.CMS_ADMIN_PHONE) {
  logger.warn(
    { event: "cms.seed.config.fallback-used", setting: "CMS_ADMIN_PHONE" },
    "Config fallback used"
  );
}
if (!process.env.CMS_ADMIN_PASSWORD) {
  logger.warn(
    { event: "cms.seed.config.fallback-used", setting: "CMS_ADMIN_PASSWORD" },
    "Config fallback used"
  );
}

const startedAt = Date.now();
const CMS_BASE_URL = process.env.CMS_BASE_URL || "https://cms.kolahatbox.ir/api";
const ADMIN_USERNAME = process.env.CMS_ADMIN_PHONE || "09155595499";
const ADMIN_PASSWORD = process.env.CMS_ADMIN_PASSWORD || "gpt";

logger.info(
  { event: "cms.seed.connection-started", origin: safeUrlOrigin(CMS_BASE_URL) },
  "Connecting to CMS"
);
logger.info(
  { event: "cms.seed.auth.started" },
  "Authenticating staff user"
);

const sdk = new PayloadSDK({
  baseURL: CMS_BASE_URL,
});

async function login(): Promise<string> {
  const result = await sdk.login({
    collection: "staff",
    data: {
      username: ADMIN_USERNAME,
      password: ADMIN_PASSWORD,
    } as any,
  });

  const token = result.token;
  if (!token) {
    throw new Error("Login failed: no token returned.");
  }

  sdk.baseInit = {
    ...sdk.baseInit,
    headers: {
      ...sdk.baseInit?.headers,
      Authorization: `JWT ${token}`,
    },
  };

  logger.info(
    { event: "cms.seed.auth.succeeded", staffId: result.user?.id },
    "Authenticated staff user"
  );
  return token;
}

function mimeType(filePath: string): string {
  const extension = path.extname(filePath).toLowerCase();
  if (extension === ".jpg" || extension === ".jpeg") return "image/jpeg";
  if (extension === ".png") return "image/png";
  if (extension === ".webp") return "image/webp";
  if (extension === ".svg") return "image/svg+xml";
  return "application/octet-stream";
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

async function fetchAllExisting<T extends { id: number }>(collection: string): Promise<T[]> {
  const all: T[] = [];
  let page = 1;
  let hasNext = true;
  while (hasNext) {
    const res = await sdk.find({
      collection: collection as any,
      limit: 100,
      page,
      depth: 0,
    });
    all.push(...(res.docs as T[]));
    hasNext = res.hasNextPage;
    page = (res.nextPage as number) || page + 1;
  }
  return all;
}

async function main() {
  await login();

  logger.info({ event: "cms.seed.source.load-started", step: "1/6" }, "Loading local seed data");
  const source = await loadSourceData();
  logger.info(
    {
      event: "cms.seed.source.loaded",
      postCount: source.posts.length,
      productCount: source.products.length,
    },
    "Loaded local seed data"
  );

  logger.info({ event: "cms.seed.media.sync-started", step: "2/6" }, "Syncing media assets to production");
  const existingMedia = await fetchAllExisting<{ id: number; filename?: string; alt?: string }>("media");
  logger.info(
    { event: "cms.seed.media.existing-loaded", mediaCount: existingMedia.length },
    "Loaded existing media items"
  );

  const mediaByNameOrAlt = new Map<string, number>();
  for (const m of existingMedia) {
    if (m.filename) {
      mediaByNameOrAlt.set(m.filename, m.id);
      const withoutExt = m.filename.replace(/\.[^.]+$/, "");
      mediaByNameOrAlt.set(withoutExt, m.id);
    }
    if (m.alt) {
      mediaByNameOrAlt.set(`alt:${m.alt}`, m.id);
    }
  }

  const assetPaths = sourceAssetPaths(source.products, source.posts);
  logger.info(
    { assetCount: assetPaths.size, event: "cms.seed.media.assets-counted" },
    "Counted unique media assets to sync"
  );

  const mediaByPublicPath = new Map<string, number>();
  let uploadedCount = 0;
  let reusedCount = 0;
  let index = 0;

  for (const [publicPath, alt] of assetPaths) {
    index += 1;
    const filename = seedAssetFilename(publicPath);
    const filenameWithoutExt = filename.replace(/\.[^.]+$/, "");

    let existingId = mediaByNameOrAlt.get(filename) 
      ?? mediaByNameOrAlt.get(filenameWithoutExt)
      ?? mediaByNameOrAlt.get(`alt:${alt}`);

    if (existingId) {
      mediaByPublicPath.set(publicPath, existingId);
      reusedCount += 1;
      continue;
    }

    const localPath = seedAssetPath(publicPath);
    const buffer = await readFile(localPath);
    const mime = mimeType(localPath);
    const file = new File([buffer], filename, { type: mime });

    try {
      const created = await sdk.create({
        collection: "media",
        data: {
          alt,
          caption: "تصویر کلاهت‌باکس",
        },
        file,
      });

      mediaByPublicPath.set(publicPath, created.id as number);
      mediaByNameOrAlt.set(filename, created.id as number);
      mediaByNameOrAlt.set(filenameWithoutExt, created.id as number);
      if (created.filename) {
        mediaByNameOrAlt.set(created.filename, created.id as number);
      }
      uploadedCount += 1;
      process.stdout.write(`\r  Uploading media [${index}/${assetPaths.size}] uploaded: ${uploadedCount}, reused: ${reusedCount}   `);
    } catch (err: any) {
      throw err;
    }
  }

  process.stdout.write("\n");
  logger.info(
    { event: "cms.seed.media.sync-completed", reusedCount, uploadedCount },
    "Media sync completed"
  );

  logger.info({ event: "cms.seed.taxonomy.sync-started", step: "3/6" }, "Syncing categories and tags");
  const existingCategories = await fetchAllExisting<{ id: number; title: string; slug: string; parent?: number | null }>("categories");
  const categoriesByTitle = new Map<string, { id: number; title: string; slug: string }>();
  for (const c of existingCategories) {
    categoriesByTitle.set(c.title, c);
  }

  let createdCategoryCount = 0;
  const parentTitles = [...new Set(source.products.map((p) => p.category))];
  for (const title of parentTitles) {
    let cat = categoriesByTitle.get(title);
    const sourceProd = source.products.find((p) => p.category === title)!;
    const mediaId = mediaByPublicPath.get(sourceProd.gallery[0]!.src)!;
    const slug = categorySlugMap[title] ?? seedSlug(title);

    if (!cat) {
      const created = await sdk.create({
        collection: "categories",
        data: {
          active: true,
          description: `مجموعه ${title} با مدل‌های منتخب و موجودی قابل سفارش.`,
          image: mediaId,
          parent: null,
          seoDescription: `خرید و بررسی مدل‌های ${title} در فروشگاه کلاهت‌باکس.`,
          seoTitle: title.slice(0, 70),
          slug,
          slugLock: false,
          title,
        },
      });
      cat = { id: created.id as number, title, slug };
      categoriesByTitle.set(title, cat);
      createdCategoryCount += 1;
    } else {
      categoriesByTitle.set(title, cat);
    }
  }

  const subcategories = new Map<string, SourceProduct>();
  for (const p of source.products) {
    subcategories.set(categoryMapKey(p.category, p.subcategory), p);
  }

  for (const [key, sourceProd] of subcategories) {
    const parentCat = categoriesByTitle.get(sourceProd.category)!;
    let childCat = categoriesByTitle.get(key);

    if (!childCat) {
      // Check existing by title & parent
      const found = existingCategories.find((c) => c.title === sourceProd.subcategory && (c.parent === parentCat.id || !c.parent));
      if (found) {
        childCat = found;
        categoriesByTitle.set(key, childCat);
      } else {
        const parentSlug = categorySlugMap[sourceProd.category] ?? "cat";
        const subSlug = categorySlugMap[sourceProd.subcategory] ?? seedSlug(sourceProd.subcategory);
        const slug = `${parentSlug}-${subSlug}`;
        const mediaId = mediaByPublicPath.get(sourceProd.gallery[0]!.src)!;

        const created = await sdk.create({
          collection: "categories",
          data: {
            active: true,
            description: `مدل‌های ${sourceProd.subcategory} از گروه ${sourceProd.category}.`,
            image: mediaId,
            parent: parentCat.id,
            seoDescription: `مدل‌های ${sourceProd.subcategory} موجود در کلاهت‌باکس.`,
            seoTitle: `${sourceProd.subcategory} | کلاهت‌باکس`.slice(0, 70),
            slug,
            slugLock: false,
            title: sourceProd.subcategory,
          },
        });
        childCat = { id: created.id as number, title: sourceProd.subcategory, slug };
        categoriesByTitle.set(key, childCat);
        createdCategoryCount += 1;
      }
    }
  }

  const existingTags = await fetchAllExisting<{ id: number; title: string; slug: string }>("tags");
  const tagsByTitle = new Map<string, { id: number; title: string; slug: string }>();
  for (const t of existingTags) {
    tagsByTitle.set(t.title, t);
  }

  const allTagTitles = [...new Set(source.products.flatMap(productTagTitles))];
  for (const title of allTagTitles) {
    if (!tagsByTitle.has(title)) {
      const slug = tagSlugMap[title] ?? seedSlug(title);
      const created = await sdk.create({
        collection: "tags",
        data: {
          slug,
          slugLock: false,
          title,
        },
      });
      tagsByTitle.set(title, { id: created.id as number, title, slug });
    }
  }
  logger.info(
    {
      categoryCount: categoriesByTitle.size,
      createdCount: createdCategoryCount,
      event: "cms.seed.taxonomy.sync-completed",
      tagCount: tagsByTitle.size,
    },
    "Categories and tags synced"
  );

  logger.info(
    { event: "cms.seed.products.sync-started", step: "4/6" },
    "Syncing products, variants, and connections"
  );
  const existingProducts = await fetchAllExisting<{ id: number; slug: string; title: string; status: string }>("products");
  const productsBySlug = new Map<string, { id: number; slug: string; title: string; status: string }>();
  for (const p of existingProducts) {
    productsBySlug.set(p.slug, p);
  }

  const existingProductCategories = await fetchAllExisting<{ id: number; product: number | { id: number }; category: number | { id: number } }>("product-categories");
  const existingProductTags = await fetchAllExisting<{ id: number; product: number | { id: number }; tag: number | { id: number } }>("product-tags");
  const existingProductMedia = await fetchAllExisting<{ id: number; product: number | { id: number }; media: number | { id: number } }>("product-media");
  const existingVariants = await fetchAllExisting<{ id: number; sku: string; product: number | { id: number } }>("product-variants");

  const variantBySku = new Map<string, number>();
  for (const v of existingVariants) {
    variantBySku.set(v.sku, v.id);
  }

  function getRelId(val: number | { id: number }): number {
    return typeof val === "number" ? val : val.id;
  }

  const prodCatSet = new Set<string>(existingProductCategories.map((r) => `${getRelId(r.product)}::${getRelId(r.category)}`));
  const prodTagSet = new Set<string>(existingProductTags.map((r) => `${getRelId(r.product)}::${getRelId(r.tag)}`));
  const prodMediaSet = new Set<string>(existingProductMedia.map((r) => `${getRelId(r.product)}::${getRelId(r.media)}`));

  let prodIndex = 0;
  for (const sourceProd of source.products) {
    prodIndex += 1;
    let prod = productsBySlug.get(sourceProd.slug);

    if (!prod) {
      const created = await sdk.create({
        collection: "products",
        data: {
          description: richTextFromParagraphs(sourceProd.description) as any,
          seoDescription: sourceProd.shortDescription.slice(0, 170),
          seoTitle: sourceProd.title.slice(0, 70),
          slug: sourceProd.slug,
          slugLock: false,
          status: "draft",
          title: sourceProd.title,
        },
      });
      prod = {
        id: created.id as number,
        slug: sourceProd.slug,
        title: sourceProd.title,
        status: "draft",
      };
      productsBySlug.set(sourceProd.slug, prod);
    } else {
      await sdk.update({
        collection: "products",
        id: prod.id,
        data: {
          description: richTextFromParagraphs(sourceProd.description) as any,
          seoDescription: sourceProd.shortDescription.slice(0, 170),
          seoTitle: sourceProd.title.slice(0, 70),
        },
      });
    }

    const parentCat = categoriesByTitle.get(sourceProd.category)!;
    const childCat = categoriesByTitle.get(categoryMapKey(sourceProd.category, sourceProd.subcategory))!;

    for (const [sortOrder, cat] of [parentCat, childCat].entries()) {
      const key = `${prod.id}::${cat.id}`;
      if (!prodCatSet.has(key)) {
        await sdk.create({
          collection: "product-categories",
          data: {
            category: cat.id,
            product: prod.id,
            sortOrder,
          },
        });
        prodCatSet.add(key);
      }
    }

    for (const tagTitle of productTagTitles(sourceProd)) {
      const tag = tagsByTitle.get(tagTitle);
      if (tag) {
        const key = `${prod.id}::${tag.id}`;
        if (!prodTagSet.has(key)) {
          await sdk.create({
            collection: "product-tags",
            data: {
              product: prod.id,
              tag: tag.id,
            },
          });
          prodTagSet.add(key);
        }
      }
    }

    for (const [sortOrder, img] of sourceProd.gallery.entries()) {
      const mediaId = mediaByPublicPath.get(img.src);
      if (mediaId) {
        const key = `${prod.id}::${mediaId}`;
        if (!prodMediaSet.has(key)) {
          await sdk.create({
            collection: "product-media",
            data: {
              isPrimary: sortOrder === 0,
              media: mediaId,
              product: prod.id,
              sortOrder,
            },
          });
          prodMediaSet.add(key);
        }
      }
    }

    // Variants
    const count = Math.min(3, Math.max(sourceProd.colors.length, sourceProd.sizes.length, 1));
    const pricingTiers = sourceProd.wholesaleTiers.map((tier) => ({
      discountBasisPoints: basisPointsForUnitPrice(sourceProd.basePrice, tier.unitPrice),
      minimumQuantity: tier.minQuantity,
    }));

    for (let i = 0; i < count; i += 1) {
      const color = sourceProd.colors[i % sourceProd.colors.length]!;
      const size = sourceProd.sizes[i % Math.max(sourceProd.sizes.length, 1)];
      const sku = i === 0 ? sourceProd.sku : `${sourceProd.sku}-${String(i + 1).padStart(2, "0")}`;
      const title = size === undefined ? color : `${color} / سایز ${String(size)}`;
      const existingVariantId = variantBySku.get(sku);

      const variantData = {
        active: true,
        compareAtPrice: (sourceProd.compareAtPrice && sourceProd.compareAtPrice > sourceProd.basePrice)
          ? sourceProd.compareAtPrice
          : null,
        price: sourceProd.basePrice,
        pricingTiers,
        product: prod.id,
        sku,
        stockQuantity: Math.floor(sourceProd.stock / count) + (i === 0 ? sourceProd.stock % count : 0),
        title,
      };

      if (!existingVariantId) {
        const createdVariant = await sdk.create({
          collection: "product-variants",
          data: variantData,
        });
        variantBySku.set(sku, createdVariant.id as number);
      } else {
        await sdk.update({
          collection: "product-variants",
          id: existingVariantId,
          data: variantData,
        });
      }
    }

    // Publish product
    if (prod.status !== "published") {
      await sdk.update({
        collection: "products",
        id: prod.id,
        data: {
          slug: sourceProd.slug,
          slugLock: false,
          status: "published",
        },
      });
      prod.status = "published";
    }

    process.stdout.write(`\r  Seeding products [${prodIndex}/${source.products.length}] ${sourceProd.title.slice(0, 30)}...   `);
  }
  process.stdout.write("\n");
  logger.info(
    { event: "cms.seed.products.sync-completed", productCount: source.products.length },
    "Products and variants synced and published"
  );

  logger.info(
    { event: "cms.seed.content.sync-started", step: "5/6" },
    "Syncing articles, pages, and globals"
  );
  // Article categories
  const existingArtCats = await fetchAllExisting<{ id: number; title: string; slug: string }>("article-categories");
  const artCatsByTitle = new Map<string, number>();
  for (const ac of existingArtCats) {
    artCatsByTitle.set(ac.title, ac.id);
  }

  let createdArticleCategoryCount = 0;
  const postCategories = [...new Set(source.posts.map((p) => p.category))];
  for (const catTitle of postCategories) {
    if (!artCatsByTitle.has(catTitle)) {
      const slug = seedSlug(catTitle);
      const created = await sdk.create({
        collection: "article-categories",
        data: {
          description: `مقالات و مطالب آموزشی در زمینه ${catTitle}.`,
          slug,
          slugLock: false,
          title: catTitle,
        },
      });
      artCatsByTitle.set(catTitle, created.id as number);
      createdArticleCategoryCount += 1;
    }
  }

  // Articles
  const existingArticles = await fetchAllExisting<{ id: number; slug: string; title: string }>("articles");
  const articlesBySlug = new Map<string, number>();
  for (const a of existingArticles) {
    articlesBySlug.set(a.slug, a.id);
  }

  let postIndex = 0;
  for (const post of source.posts) {
    postIndex += 1;
    const coverMediaId = mediaByPublicPath.get(post.cover.src);
    const catId = artCatsByTitle.get(post.category);

    const relatedProductIds = post.relatedProductSlugs
      .map((slug) => productsBySlug.get(slug)?.id)
      .filter((id): id is number => typeof id === "number");

    const articleData = {
      category: catId!,
      content: richTextFromBlogBlocks(post.blocks) as any,
      cover: coverMediaId ?? null,
      excerpt: post.excerpt,
      isFeatured: post.isFeatured,
      relatedProducts: relatedProductIds,
      seoDescription: post.excerpt.slice(0, 170),
      seoTitle: post.title.slice(0, 70),
      slug: post.slug,
      slugLock: false,
      status: "published" as const,
      title: post.title,
    };

    const existingArtId = articlesBySlug.get(post.slug);
    if (!existingArtId) {
      const created = await sdk.create({
        collection: "articles",
        data: { ...articleData, _status: "published" },
        draft: false,
      });
      articlesBySlug.set(post.slug, created.id as number);
    } else {
      await sdk.update({
        collection: "articles",
        id: existingArtId,
        data: { ...articleData, _status: "published" },
        draft: false,
      });
    }
    process.stdout.write(`\r  Seeding articles [${postIndex}/${source.posts.length}] ${post.title.slice(0, 30)}...   `);
  }
  process.stdout.write("\n");
  logger.info(
    {
      articleCount: source.posts.length,
      createdCount: createdArticleCategoryCount,
      event: "cms.seed.articles.sync-completed",
    },
    "Blog articles synced and published"
  );

  // Pages
  const existingPages = await fetchAllExisting<{ id: number; slug: string; title: string }>("pages");
  const pagesBySlug = new Map<string, number>();
  for (const p of existingPages) pagesBySlug.set(p.slug, p.id);

  const pages = [
    {
      description: "داستان، رویکرد و معیارهای فروشگاه تخصصی کلاهت‌باکس.",
      paragraphs: [
        "کلاهت‌باکس یک فروشگاه تخصصی برای انتخاب و خرید کلاه است؛ با تمرکز بر اطلاعات روشن محصول، موجودی واقعی و قیمت‌گذاری شفاف.",
        "هر محصول با تصویر، تنوع، موجودی و قیمت تعدادی ثبت می‌شود تا تصمیم‌گیری پیش از خرید ساده‌تر و دقیق‌تر باشد.",
        "هدف ما ساختن تجربه‌ای یکپارچه از انتخاب محصول تا پرداخت، ارسال و پیگیری سفارش است.",
      ],
      slug: "about-us",
      title: "درباره کلاهت‌باکس",
    },
    {
      description: "راه‌های ارتباط با پشتیبانی و واحد فروش کلاهت‌باکس.",
      paragraphs: [
        "برای پرسش درباره محصول، سفارش، پرداخت یا حساب کاربری می‌توانید از فرم تماس استفاده کنید.",
        "پیام شما مستقیم در سامانه فروشگاه ثبت می‌شود و تیم پشتیبانی آن را بررسی خواهد کرد.",
      ],
      slug: "contact",
      title: "تماس با ما",
    },
    {
      description: "شرایط اولیه همکاری تأمین‌کنندگان با کلاهت‌باکس.",
      paragraphs: [
        "تأمین‌کنندگان و تولیدکنندگان کلاه می‌توانند اطلاعات مجموعه، گروه محصولات و ظرفیت تقریبی خود را برای بررسی ارسال کنند.",
        "کیفیت پایدار، اطلاعات تماس معتبر، توان تأمین و شفافیت شرایط همکاری از معیارهای بررسی درخواست‌ها هستند.",
        "ثبت درخواست به‌معنای تأیید همکاری نیست و نتیجه پس از بررسی داخلی اعلام می‌شود.",
      ],
      slug: "cooperation",
      title: "همکاری با تأمین‌کنندگان",
    },
  ];

  for (const p of pages) {
    const pageData = {
      content: richTextFromParagraphs(p.paragraphs) as any,
      seoDescription: p.description,
      seoTitle: p.title,
      slug: p.slug,
      slugLock: false,
      title: p.title,
    };
    const existingPageId = pagesBySlug.get(p.slug);
    if (!existingPageId) {
      await sdk.create({ collection: "pages", data: pageData });
    } else {
      await sdk.update({ collection: "pages", id: existingPageId, data: pageData });
    }
  }
  logger.info(
    {
      event: "cms.seed.pages.sync-completed",
      pageCount: pages.length,
      slugs: pages.map((p) => p.slug),
    },
    "Pages synced"
  );

  // Globals
  try {
    await sdk.updateGlobal({
      slug: "navigation",
      data: {
        items: [
          { label: "خانه", newTab: false, sortOrder: 0, url: "/" },
          { label: "فروشگاه", newTab: false, sortOrder: 1, url: "/shop" },
          { label: "مجله", newTab: false, sortOrder: 2, url: "/blogs" },
          { label: "درباره ما", newTab: false, sortOrder: 3, url: "/about-us" },
          { label: "تماس با ما", newTab: false, sortOrder: 4, url: "/contact" },
          { label: "همکاری", newTab: false, sortOrder: 5, url: "/cooperation" },
        ],
      },
    });
    logger.info({ event: "cms.seed.globals.updated", slug: "navigation" }, "Updated navigation global");
  } catch (err: any) {
    logger.warn({ err, event: "cms.seed.globals.update-failed", slug: "navigation" }, "Failed to update navigation global");
  }

  try {
    await sdk.updateGlobal({
      slug: "store-settings",
      data: {
        defaultSeoDescription: "فروشگاه تخصصی کلاه با موجودی واقعی، قیمت تعدادی و ارسال سراسری.",
        defaultSeoTitle: "کلاهت‌باکس | فروشگاه تخصصی کلاه",
        orderNumberPrefix: "KBX",
        paymentTimeoutMinutes: 20,
        storeName: "کلاهت‌باکس",
      },
    });
    logger.info({ event: "cms.seed.globals.updated", slug: "store-settings" }, "Updated store-settings global");
  } catch (err: any) {
    logger.warn({ err, event: "cms.seed.globals.update-failed", slug: "store-settings" }, "Failed to update store-settings global");
  }

  logger.info(
    { event: "cms.seed.commerce.sync-started", step: "6/6" },
    "Syncing shipping methods and discount codes"
  );
  const shippingRows = [
    {
      code: "courier",
      deliveryEstimate: "تحویل همان روز در محدوده شهر",
      freeAbove: 3_500_000,
      price: 120_000,
      sortOrder: 0,
      title: "پیک درون‌شهری",
    },
    {
      code: "post",
      deliveryEstimate: "۲ تا ۴ روز کاری",
      freeAbove: 2_500_000,
      price: 89_000,
      sortOrder: 1,
      title: "پست پیشتاز",
    },
    {
      code: "tipax",
      deliveryEstimate: "۱ تا ۳ روز کاری",
      freeAbove: 4_000_000,
      price: 145_000,
      sortOrder: 2,
      title: "تیپاکس",
    },
  ];

  const existingShipping = await fetchAllExisting<{ id: number; code: string }>("shipping-methods");
  const shippingByCode = new Map<string, number>();
  for (const s of existingShipping) shippingByCode.set(s.code, s.id);

  for (const s of shippingRows) {
    const existingId = shippingByCode.get(s.code);
    if (!existingId) {
      await sdk.create({ collection: "shipping-methods", data: { active: true, ...s } });
    } else {
      await sdk.update({ collection: "shipping-methods", id: existingId, data: { active: true, ...s } });
    }
  }

  const discountRows = [
    {
      active: true,
      basisPoints: 1_000,
      code: "welcome10",
      endsAt: "2027-12-29T20:30:00.000Z",
      fixedAmount: null,
      kind: "percentage" as const,
      maxDiscount: 500_000,
      minSubtotal: 500_000,
      perCustomerLimit: 1,
      scope: "all" as const,
      startsAt: "2026-01-01T00:00:00.000Z",
      usageLimit: 1_000,
    },
    {
      active: true,
      basisPoints: 2_000,
      code: "kolah20",
      endsAt: "2027-12-29T20:30:00.000Z",
      fixedAmount: null,
      kind: "percentage" as const,
      maxDiscount: 1_000_000,
      minSubtotal: 1_000_000,
      perCustomerLimit: 1,
      scope: "all" as const,
      startsAt: "2026-01-01T00:00:00.000Z",
      usageLimit: 500,
    },
  ];

  const existingDiscounts = await fetchAllExisting<{ id: number; code: string }>("discounts");
  const discountsByCode = new Map<string, number>();
  for (const d of existingDiscounts) discountsByCode.set(d.code, d.id);

  for (const d of discountRows) {
    const existingId = discountsByCode.get(d.code);
    if (!existingId) {
      await sdk.create({ collection: "discounts", data: d });
    } else {
      await sdk.update({ collection: "discounts", id: existingId, data: d });
    }
  }
  logger.info(
    {
      discountCount: discountRows.length,
      event: "cms.seed.commerce.sync-completed",
      shippingMethodCount: shippingRows.length,
    },
    "Shipping methods and discounts synced"
  );

  logger.info(
    {
      articleCount: articlesBySlug.size,
      categoryCount: categoriesByTitle.size,
      discountCount: discountRows.length,
      durationMs: Math.max(0, Date.now() - startedAt),
      event: "cms.seed.completed",
      mediaCount: mediaByPublicPath.size,
      outcome: "success",
      pageCount: pages.length,
      productCount: productsBySlug.size,
      shippingMethodCount: shippingRows.length,
      tagCount: tagsByTitle.size,
    },
    "Production seed completed successfully"
  );
}

main().catch((err) => {
  logger.fatal(
    {
      durationMs: Math.max(0, Date.now() - startedAt),
      err,
      event: "cms.seed.failed",
      outcome: "failure",
    },
    "Fatal error during seed execution"
  );
  process.exit(1);
});
