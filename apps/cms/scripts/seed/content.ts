import { shopIdentity } from "@repo/schema/content/shop-identity";

import type { SeedCatalog } from "./catalog";
import type { SeedClock } from "./seed-clock";
import type { SeedRuntime } from "./seed-helpers";
import type { SourceBlogPost } from "./source-data";

import { richTextFromBlogBlocks, richTextFromParagraphs } from "./rich-text";
import { daysBefore, requiredMapValue, requiredSeedValue, upsert } from "./seed-helpers";

/** The articles went out one by one: the newest two days before the run, and one every nine days before that. */
const NEWEST_ARTICLE_DAYS = 2;
const ARTICLE_INTERVAL_DAYS = 9;

const articleCategorySlugs: Record<string, string> = {
  "ایده و چیدمان": "ideas",
  "راهنمای خرید": "buying-guides",
  "نگهداری": "care",
};

const faqItems = [
  [
    "قیمت‌های فروشگاه چگونه محاسبه می‌شوند؟",
    "قیمت هر تنوع و پله‌های تخفیف تعدادی مستقیماً از اطلاعات ثبت‌شده در فروشگاه محاسبه می‌شود و پیش از افزودن به سبد قابل مشاهده است.",
    "pricing",
  ],
  [
    "آیا امکان ثبت سفارش اینترنتی وجود دارد؟",
    "بله. پس از ورود، محصول و تعداد موردنظر را به سبد اضافه کنید، نشانی و روش ارسال را انتخاب کنید و پرداخت را انجام دهید.",
    "orders",
  ],
  [
    "ارسال سفارش چقدر زمان می‌برد؟",
    "زمان تقریبی تحویل برای هر روش ارسال نمایش داده می‌شود. سفارش‌های آماده معمولاً بین یک تا چهار روز کاری تحویل می‌شوند.",
    "shipping",
  ],
  [
    "چطور وضعیت سفارش را پیگیری کنم؟",
    "در بخش سفارش‌های حساب کاربری، وضعیت پرداخت، آماده‌سازی و ارسال هر سفارش همراه با تاریخچه آن نمایش داده می‌شود.",
    "orders",
  ],
  [
    "برای خرید عمده چه تخفیفی در نظر گرفته می‌شود؟",
    "محصول‌های دارای قیمت تعدادی، پله‌های تخفیف مشخص دارند. با افزایش تعداد، قیمت واحد به‌صورت خودکار بر اساس مناسب‌ترین پله محاسبه می‌شود.",
    "pricing",
  ],
] as const;

const pages = [
  {
    description: `داستان، رویکرد و معیارهای ${shopIdentity.name}.`,
    paragraphs: [
      `${shopIdentity.name} یک فروشگاه اینترنتی است؛ با تمرکز بر اطلاعات روشن محصول، موجودی واقعی و قیمت‌گذاری شفاف.`,
      "هر محصول با تصویر، تنوع، موجودی و قیمت تعدادی ثبت می‌شود تا تصمیم‌گیری پیش از خرید ساده‌تر و دقیق‌تر باشد.",
      "هدف ما ساختن تجربه‌ای یکپارچه از انتخاب محصول تا پرداخت، ارسال و پیگیری سفارش است.",
    ],
    slug: "about-us",
    title: `درباره ${shopIdentity.name}`,
  },
] as const;

/** Articles, the page about the shop and the questions. What the staff take off the site stays off it on a later run. */
export async function seedContent(
  runtime: SeedRuntime,
  clock: SeedClock,
  posts: SourceBlogPost[],
  mediaByPath: SeedCatalog["mediaByPath"],
): Promise<void> {
  await seedArticles(runtime, clock, posts, mediaByPath);

  for (const page of pages) {
    await upsert(
      runtime,
      "pages",
      { slug: { equals: page.slug, }, },
      {
        content: richTextFromParagraphs([...page.paragraphs]),
        seoDescription: page.description,
        seoTitle: page.title,
        slug: page.slug,
        slugLock: false,
        title: page.title,
      },
      { _status: "published", publishedAt: runtime.now.toISOString(), },
    );
  }

  for (const [sortOrder, [question, answer, category]] of faqItems.entries()) {
    await upsert(
      runtime,
      "faqs",
      { question: { equals: question, }, },
      { answer: richTextFromParagraphs([answer]), category, question, sortOrder, },
      { published: true, },
    );
  }
}

async function seedArticles(
  runtime: SeedRuntime,
  clock: SeedClock,
  posts: SourceBlogPost[],
  mediaByPath: SeedCatalog["mediaByPath"],
): Promise<void> {
  const categories = new Map<string, number>();

  for (const title of new Set(posts.map((post) => post.category))) {
    const category = await upsert(
      runtime,
      "article-categories",
      { title: { equals: title, }, },
      {
        description: `مقاله‌ها و راهنماهای ${shopIdentity.name} در موضوع ${title}.`,
        slug: requiredSeedValue(articleCategorySlugs[title], `the slug of the article category ${title}`),
        slugLock: false,
        title,
      },
      { active: true, },
    );
    categories.set(title, category.id);
  }

  for (const [index, post] of posts.entries()) {
    // The collection stamps the publication with the time of the save.
    clock.moveTo(daysBefore(runtime.now, NEWEST_ARTICLE_DAYS + index * ARTICLE_INTERVAL_DAYS));
    await upsert(
      runtime,
      "articles",
      { slug: { equals: post.slug, }, },
      {
        category: requiredMapValue(categories, post.category),
        content: richTextFromBlogBlocks(post.blocks),
        excerpt: post.excerpt,
        featuredImage: requiredMapValue(mediaByPath, post.cover.src).id,
        seoDescription: post.excerpt.slice(0, 170).trimEnd(),
        seoTitle: post.title.slice(0, 70).trimEnd(),
        slug: post.slug,
        slugLock: false,
        title: post.title,
      },
      { _status: "published", author: runtime.admin?.id ?? null, },
    );
  }
  clock.moveTo(runtime.now);
}
