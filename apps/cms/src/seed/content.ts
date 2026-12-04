import type { Staff } from "../generated/payload-types";
import type { SeedCatalog } from "./catalog";
import type { SeedRuntime } from "./seed-helpers";
import type { SourceBlogPost } from "./source-data";

import { richTextFromBlogBlocks, richTextFromParagraphs } from "./rich-text";
import { recordSeedAction, SEED_CONTEXT, seedSlug, upsert } from "./seed-helpers";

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
] as const;

export async function seedContent(
  runtime: SeedRuntime,
  posts: SourceBlogPost[],
  catalog: SeedCatalog,
  staffByDisplayName: Map<string, Staff>,
): Promise<void> {
  await runtime.payload.updateGlobal({
    context: SEED_CONTEXT,
    data: {
      items: [
        { label: "خانه", newTab: false, sortOrder: 0, url: "/", },
        { label: "فروشگاه", newTab: false, sortOrder: 1, url: "/shop", },
        { label: "مجله", newTab: false, sortOrder: 2, url: "/blogs", },
        { label: "درباره ما", newTab: false, sortOrder: 3, url: "/about-us", },
        { label: "تماس با ما", newTab: false, sortOrder: 4, url: "/contact", },
        { label: "همکاری", newTab: false, sortOrder: 5, url: "/cooperation", },
      ],
    },
    overrideAccess: true,
    slug: "navigation",
    user: runtime.admin,
  });
  recordSeedAction(runtime.summary, "global:navigation", "updated");

  await runtime.payload.updateGlobal({
    context: SEED_CONTEXT,
    data: {
      defaultSeoDescription: "فروشگاه تخصصی کلاه با موجودی واقعی، قیمت تعدادی و ارسال سراسری.",
      defaultSeoTitle: "کلاهت‌باکس | فروشگاه تخصصی کلاه",
      orderNumberPrefix: "KBX",
      paymentTimeoutMinutes: 20,
      storeName: "کلاهت‌باکس",
      supportEmail: "support@kolahatbox.com",
      supportPhone: "+982151701000",
    },
    overrideAccess: true,
    slug: "store-settings",
    user: runtime.admin,
  });
  recordSeedAction(runtime.summary, "global:store-settings", "updated");

  // Empty data: field defaults create the row; owner edits survive a re-run.
  await runtime.payload.updateGlobal({
    context: SEED_CONTEXT,
    data: {},
    overrideAccess: true,
    slug: "commerce-policy",
    user: runtime.admin,
  });
  recordSeedAction(runtime.summary, "global:commerce-policy", "updated");

  const articleCategorySlugMap: Record<string, string> = {
    "راهنمای استایل و انتخاب کلاه": "style-and-hat-guide",
  };

  const articleCategories = new Map<string, number>();

  for (const title of new Set(posts.map((post) => post.category))) {

    const category = await upsert(
      runtime,
      "article-categories",
      { title: { equals: title, }, },
      {
        active: true,
        description: `مقاله‌ها و راهنماهای کلاهت‌باکس در موضوع ${title}.`,
        slug: articleCategorySlugMap[title] ?? seedSlug(title),
        slugLock: false,
        title,
      },
    );
    articleCategories.set(title, category.id);
  }

  for (const [index, post] of posts.entries()) {
    const category = articleCategories.get(post.category);
    const author = staffByDisplayName.get(post.author) ?? runtime.admin;
    const featuredImage = catalog.mediaByPath.get(post.cover.src);

    if (!category || !featuredImage) {
      throw new Error(`Article dependencies not found: ${post.slug}`);
    }
    await upsert(
      runtime,
      "articles",
      {
        or: [
          { slug: { equals: post.slug, }, },
          { title: { equals: post.title, }, },
        ],
      },
      {
        _status: "published",
        author: author.id,
        category,
        content: richTextFromBlogBlocks(post.blocks),
        excerpt: post.excerpt,
        featuredImage: featuredImage.id,
        publishedAt: new Date(Date.UTC(2026, 7, 30 - index, 8, 0)).toISOString(),
        publishedBy: runtime.admin.id,
        seoDescription: post.excerpt.slice(0, 170),
        seoTitle: post.title.slice(0, 70),
        slug: post.slug,
        slugLock: false,
        title: post.title,
      },
    );
  }

  for (const page of pages) {
    await upsert(
      runtime,
      "pages",
      {
        or: [
          { slug: { equals: page.slug, }, },
          { title: { equals: page.title, }, },
        ],
      },
      {
        _status: "published",
        content: richTextFromParagraphs([...page.paragraphs]),
        publishedAt: new Date(Date.UTC(2026, 7, 15, 8, 0)).toISOString(),
        seoDescription: page.description,
        seoTitle: page.title,
        slug: page.slug,
        slugLock: false,
        title: page.title,
      },
    );
  }

  for (const [sortOrder, [question, answer, category]] of faqItems.entries()) {
    await upsert(
      runtime,
      "faqs",
      { question: { equals: question, }, },
      {
        answer: richTextFromParagraphs([answer]),
        category,
        published: true,
        question,
        sortOrder,
      },
    );
  }
}
