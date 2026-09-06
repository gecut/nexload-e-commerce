import Link from "next/link";

import { BlogCard } from "@/modules/blog";
import { CmsRichText } from "@/shared/ui/cms-rich-text";
import { ArrowLeftIcon } from "@/shared/ui/icons";
import { ProductCard } from "@/shared/ui/product-card";

import type { HomeLandingData } from "./home-types";

type HomeCommerceSectionsProps = {
  articles: HomeLandingData["latestArticles"]
  faqs: HomeLandingData["faqs"]
  products: HomeLandingData["featuredProducts"]
};

export function HomeCommerceSections({ articles, faqs, products }: HomeCommerceSectionsProps) {
  return (
    <>
      <FeaturedProductsSection products={products} />
      <LatestArticlesSection articles={articles} />
      <FaqSection faqs={faqs} />
    </>
  );
}

function FeaturedProductsSection({ products }: Pick<HomeCommerceSectionsProps, "products">) {
  if (products.length === 0) return null;

  return (
    <section className="mb-28 bg-accent py-20 text-background" id="products">
      <div className="site-container">
        <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"><h2 className="text-3xl font-black md:text-5xl">محصولات منتخب</h2><Link className="inline-flex items-center gap-2 font-black" href="/shop">مشاهده فروشگاه<ArrowLeftIcon className="size-5" /></Link></div>
        <div className="hide-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-5 md:mx-0 md:grid md:grid-cols-2 md:px-0 xl:grid-cols-4">
          {products.map((product) => <div key={String(product.id)} className="w-[80vw] max-w-[21rem] shrink-0 snap-start text-foreground md:w-auto md:max-w-none"><ProductCard product={product} /></div>)}
        </div>
      </div>
    </section>
  );
}

function LatestArticlesSection({ articles }: Pick<HomeCommerceSectionsProps, "articles">) {
  if (articles.length === 0) return null;

  return (
    <section className="site-container mb-28 border-y py-14">
      <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"><h2 className="text-3xl font-black md:text-4xl">راهنماهایی برای انتخاب بهتر</h2><Link className="inline-flex items-center gap-2 font-black text-accent" href="/blogs">همه مقاله‌ها<ArrowLeftIcon className="size-5" /></Link></div>
      <div className="grid gap-7 md:grid-cols-2 xl:grid-cols-3">{articles.slice(0, 3).map((article) => <BlogCard key={String(article.id)} article={article} />)}</div>
    </section>
  );
}

function FaqSection({ faqs }: Pick<HomeCommerceSectionsProps, "faqs">) {
  if (faqs.length === 0) return null;

  return (
    <section className="site-container mb-12" id="faq">
      <h2 className="text-3xl font-black md:text-5xl">پرسش‌های متداول</h2>
      <div className="mt-9 grid gap-3">
        {faqs.slice(0, 8).map((faq, index) => (
          <details key={String(faq.id)} className="group rounded-2xl border bg-background px-5 open:shadow-surface md:px-7" open={index === 0}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-black md:text-lg"><span>{faq.question}</span><span className="grid size-9 shrink-0 place-items-center rounded-full border text-accent transition-transform group-open:rotate-45">+</span></summary>
            <div className="rich-text border-t pb-6 pt-3 text-sm"><CmsRichText data={faq.answer} /></div>
          </details>
        ))}
      </div>
    </section>
  );
}
