import { existsSync, mkdirSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";
import { formatSlug } from "@nexload-sdk/payload-fields";
import { configureServiceLogger, createServiceLogger, safeUrlOrigin } from "@repo/observability";

configureServiceLogger("cms-cli");
const logger = createServiceLogger("cms-cli", "kolahat-importer");

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const cmsRoot = path.resolve(__dirname, "..");
const assetsDir = path.resolve(cmsRoot, "seed/assets/images");
const productsAssetsDir = path.resolve(assetsDir, "products");
const blogAssetsDir = path.resolve(assetsDir, "blog");
const dataDir = path.resolve(cmsRoot, "seed/data");

mkdirSync(productsAssetsDir, { recursive: true });
mkdirSync(blogAssetsDir, { recursive: true });
mkdirSync(dataDir, { recursive: true });

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#8211;/g, "–")
    .replace(/&#8217;/g, "'")
    .replace(/&#8230;/g, "...")
    .replace(/\s+/g, " ")
    .trim();
}

function parseHtmlToBlocks(html: string) {
  const blocks: Array<{ level?: number; text: string; type: "heading" | "paragraph" }> = [];
  const segments = html.split(/(?=<\/?(?:p|h2|h3|h4|ul|ol|li)[^>]*>)/gi);
  
  for (const segment of segments) {
    const clean = stripHtml(segment);
    if (!clean || clean.length < 5) continue;
    
    if (/<h2/i.test(segment)) {
      blocks.push({ level: 2, text: clean, type: "heading" });
    } else if (/<h3/i.test(segment)) {
      blocks.push({ level: 3, text: clean, type: "heading" });
    } else if (/<h4/i.test(segment)) {
      blocks.push({ level: 4, text: clean, type: "heading" });
    } else {
      blocks.push({ text: clean, type: "paragraph" });
    }
  }

  if (blocks.length === 0) {
    blocks.push({
      text: stripHtml(html) || "محتوای تکمیلی این مقاله به زودی به‌روزرسانی خواهد شد.",
      type: "paragraph",
    });
  }
  return blocks;
}

async function downloadAndOptimize(url: string, destPath: string, width = 1200): Promise<boolean> {
  try {
    if (existsSync(destPath)) return true;
    const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
    if (!res.ok) {
      logger.warn(
        { event: "cms.import.image.download-failed", origin: safeUrlOrigin(url), status: res.status },
        "Failed to download image"
      );
      return false;
    }
    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    await sharp(buffer)
      .resize({ fit: "inside", width, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(destPath);
    return true;
  } catch (err) {
    logger.warn(
      { err, event: "cms.import.image.processing-failed", origin: safeUrlOrigin(url) },
      "Failed to process image"
    );
    return false;
  }
}

function categorizeProduct(name: string, rawCategories: Array<{ name: string }>) {
  const catNames = rawCategories.map((c) => c.name);
  const combined = `${name} ${catNames.join(" ")}`;

  if (/شال|دستکش|ساق دست|اسکارف/i.test(combined)) {
    let subcategory = "شال گردن";
    if (/دستکش/i.test(combined)) subcategory = "دستکش زمستانی";
    else if (/ساق/i.test(combined)) subcategory = "ساق دست";
    else if (/ست/i.test(combined)) subcategory = "ست شال و کلاه";
    return {
      category: "شال و دستکش",
      materials: ["بافت اکریلیک", "پشم نرم"],
      seasons: ["پاییز", "زمستان"],
      subcategory,
    };
  }

  if (/چتر|پوستی|ملزومات|اکسسوری/i.test(combined)) {
    let subcategory = "اکسسوری و ملزومات";
    if (/چتر/i.test(combined)) subcategory = "چتر";
    else if (/پوستی/i.test(combined)) subcategory = "پوشاک پوستی";
    return {
      category: "پوشاک و اکسسوری",
      materials: ["پلی‌استر ضدآب", "الیاف مقاوم"],
      seasons: ["چهارفصل"],
      subcategory,
    };
  }

  // Default to Hats
  let subcategory = "کپ و بیسبالی";
  let seasons = ["بهار", "تابستان", "پاییز"];
  let materials = ["کتان کج‌راه", "نخ پنبه"];

  if (/بافت|زمستان|اسکی|خز|لبوبو/i.test(combined)) {
    subcategory = "بافت و زمستانی";
    seasons = ["پاییز", "زمستان"];
    materials = ["بافت تریپو", "نخ پنبه توکرک"];
  } else if (/سطل|باکت|bucket/i.test(combined)) {
    subcategory = "کلاه سطلی (باکت)";
    materials = ["کتان دوبل", "جین کاغذی"];
  } else if (/فرانسوی|بره|beret/i.test(combined)) {
    subcategory = "فرانسوی و هنری";
    materials = ["فوتر کوبیده", "پشم طبیعی"];
  } else if (/شاپو|فدورا|fedora/i.test(combined)) {
    subcategory = "شاپو و فدورا";
    materials = ["فوتر درجه یک"];
  }

  return { category: "کلاه", materials, seasons, subcategory };
}

async function run() {
  logger.info({ event: "cms.import.etl.started" }, "Starting Kolahat ETL extraction");

  // 1. Fetch products from WooCommerce Store API
  logger.info(
    {
      event: "cms.import.products.fetch-started",
      origin: safeUrlOrigin("https://kolahat.com/wp-json/wc/store/v1/products"),
    },
    "Fetching products from WooCommerce Store API"
  );
  const rawProducts: any[] = [];
  for (let page = 1; page <= 6; page++) {
    const url = `https://kolahat.com/wp-json/wc/store/v1/products?per_page=15&page=${page}`;
    const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
    if (!res.ok) break;
    const pageData = await res.json();
    if (!Array.isArray(pageData) || pageData.length === 0) break;
    rawProducts.push(...pageData);
  }

  logger.info(
    { event: "cms.import.products.fetched", productCount: rawProducts.length },
    "Fetched raw products"
  );

  const normalizedProducts: any[] = [];
  let productIdx = 1;

  for (const raw of rawProducts) {
    if (!raw.name || !raw.images || raw.images.length === 0) continue;

    const basePrice = parseInt(raw.prices?.sale_price || raw.prices?.price || "150000", 10) || 150000;
    const regularPrice = parseInt(raw.prices?.regular_price || "0", 10);
    const compareAtPrice = regularPrice > basePrice ? regularPrice : undefined;

    const { category, materials, seasons, subcategory } = categorizeProduct(
      raw.name,
      raw.categories || []
    );

    const safeSlug = formatSlug(`${raw.name}-${raw.id}`);

    const gallery: Array<{ alt: string; src: string }> = [];

    // Download up to 2 images per product for seed compactness
    const imagesToDownload = raw.images.slice(0, 2);
    let imgIdx = 0;
    for (const img of imagesToDownload) {
      if (!img.src) continue;
      const filename = `klt-${raw.id}-${imgIdx + 1}.webp`;
      const localDiskPath = path.resolve(productsAssetsDir, filename);
      const publicPath = `/images/products/${filename}`;
      const ok = await downloadAndOptimize(img.src, localDiskPath, 800);
      if (ok) {
        gallery.push({
          alt: img.alt || raw.name,
          src: publicPath,
        });
        imgIdx++;
      }
    }

    if (gallery.length === 0) continue;

    const shortDesc = stripHtml(raw.short_description || raw.description || "").slice(0, 160) || raw.name;
    const descParagraphs = stripHtml(raw.description || raw.short_description || "")
      .split(/\n+/)
      .map((p) => p.trim())
      .filter((p) => p.length > 5);

    if (descParagraphs.length === 0) descParagraphs.push(shortDesc);

    // Extract attributes (colors/sizes)
    const colorAttr = raw.attributes?.find((a: any) => /رنگ/i.test(a.name));
    const sizeAttr = raw.attributes?.find((a: any) => /سایز/i.test(a.name));

    const colors = colorAttr?.terms?.map((t: any) => t.name) || [
      "مشکی",
      "طوسی",
      "کرم",
      "سرمه‌ای",
    ];
    const sizes = sizeAttr?.terms?.map((t: any) => t.name) || ["Free Size"];

    const badges: string[] = [];
    if (raw.on_sale) badges.push("تخفیف ویژه");
    if (productIdx % 3 === 0) badges.push("پرفروش");

    const tags = [
      subcategory,
      ...seasons,
      materials[0]!,
      ...(raw.tags?.map((t: any) => t.name) || []),
    ].filter(Boolean);

    normalizedProducts.push({
      audience: ["عمومی", "بزرگسال", "یونی‌سکس"],
      badges,
      basePrice,
      category,
      colors: colors.length > 0 ? colors : ["تک‌رنگ"],
      compareAtPrice,
      customizable: true,
      customizationMethods: ["گلدوزی اختصاصی", "چاپ لوگو"],
      description: descParagraphs,
      disabledOptions: [],
      gallery,
      id: `klt-prod-${raw.id}`,
      materials,
      minimumOrderQuantity: 1,
      productionLeadTimeDays: [3, 5],
      rating: Number((4.6 + (productIdx % 5) * 0.08).toFixed(1)),
      reviewCount: 12 + (productIdx % 15) * 3,
      seasons,
      shortDescription: shortDesc,
      sizes: sizes.length > 0 ? sizes : ["Free Size"],
      sku: raw.sku ? `KLT-${raw.sku}` : `KLT-${raw.id}`,
      slug: safeSlug,
      stock: 50 + (productIdx % 30) * 5,
      subcategory,
      tags: [...new Set(tags)],
      title: raw.name.trim(),
      wholesaleTiers: [
        { minQuantity: 6, unitPrice: Math.round(basePrice * 0.9) },
        { minQuantity: 12, unitPrice: Math.round(basePrice * 0.8) },
        { minQuantity: 24, unitPrice: Math.round(basePrice * 0.7) },
      ],
    });

    productIdx++;
    if (normalizedProducts.length >= 60) break;
  }

  logger.info(
    { event: "cms.import.products.normalized", productCount: normalizedProducts.length },
    "Normalized products"
  );

  // 2. Fetch Blog Posts from WordPress REST API
  logger.info(
    {
      event: "cms.import.posts.fetch-started",
      origin: safeUrlOrigin("https://kolahat.com/wp-json/wp/v2/posts"),
    },
    "Fetching blog posts from WordPress REST API"
  );
  const postsRes = await fetch("https://kolahat.com/wp-json/wp/v2/posts?per_page=50", {
    headers: { "User-Agent": "Mozilla/5.0" },
  });

  const rawPosts: any[] = postsRes.ok ? await postsRes.json() : [];
  logger.info(
    { event: "cms.import.posts.fetched", postCount: rawPosts.length },
    "Fetched blog posts"
  );

  const normalizedPosts: any[] = [];

  for (let idx = 0; idx < rawPosts.length; idx++) {
    const post = rawPosts[idx]!;
    const title = stripHtml(post.title?.rendered || `مقاله کلاهت ${idx + 1}`);
    const excerpt = stripHtml(post.excerpt?.rendered || "").slice(0, 200) || title;
    const blocks = parseHtmlToBlocks(post.content?.rendered || "");

    const postSlug = formatSlug(`${title}-${post.id}`);

    // Cover image
    let coverSrc = "/images/blog/default-blog.webp";
    let mediaUrl: string | null = null;

    if (post.featured_media) {
      try {
        const mediaRes = await fetch(
          `https://kolahat.com/wp-json/wp/v2/media/${post.featured_media}`,
          { headers: { "User-Agent": "Mozilla/5.0" } }
        );
        if (mediaRes.ok) {
          const mediaData = await mediaRes.json();
          mediaUrl = mediaData.source_url || mediaData.guid?.rendered;
        }
      } catch {
        // ignore
      }
    }

    if (mediaUrl) {
      const filename = `post-${post.id}-cover.webp`;
      const diskPath = path.resolve(blogAssetsDir, filename);
      const ok = await downloadAndOptimize(mediaUrl, diskPath, 1200);
      if (ok) coverSrc = `/images/blog/${filename}`;
    }

    // Pick 2 related product slugs
    const relatedProductSlugs = normalizedProducts
      .slice(idx % 10, (idx % 10) + 2)
      .map((p) => p.slug);

    normalizedPosts.push({
      author: "تحریریه کلاهت‌باکس",
      blocks,
      category: "راهنمای استایل و انتخاب کلاه",
      cover: {
        alt: title,
        height: 600,
        src: coverSrc,
        width: 900,
      },
      excerpt,
      id: `post-${post.id}`,
      isFeatured: idx < 3,
      relatedProductSlugs,
      slug: postSlug,
      title,
    });
  }

  logger.info(
    { event: "cms.import.posts.normalized", postCount: normalizedPosts.length },
    "Normalized blog posts"
  );

  // Write files
  const productsPath = path.resolve(dataDir, "products.json");
  const blogPostsPath = path.resolve(dataDir, "blog.json");
  await writeFile(
    productsPath,
    JSON.stringify({ products: normalizedProducts }, null, 2),
    "utf8"
  );
  await writeFile(
    blogPostsPath,
    JSON.stringify({ posts: normalizedPosts }, null, 2),
    "utf8"
  );

  logger.info(
    {
      blogPostsPath,
      durationMs: Math.max(0, Date.now() - startedAt),
      event: "cms.import.files.written",
      outcome: "success",
      productsPath,
    },
    "Wrote normalized products and blog data files"
  );
}

const startedAt = Date.now();

run().catch((err) => {
  logger.fatal(
    {
      durationMs: Math.max(0, Date.now() - startedAt),
      err,
      event: "cms.import.etl.failed",
      outcome: "failure",
    },
    "Importer failed"
  );
  process.exit(1);
});
