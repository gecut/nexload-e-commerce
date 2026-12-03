import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { UserCircle as UserIcon } from "@solar-icons/react-perf/category/users/Linear";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { getArticle } from "@/modules/content/server";
import { getCatalog } from "@/modules/shop/server";
import { formatDate } from "@/shared/lib/format";
import { CdnImage } from "@/shared/ui/cdn-image";
import { CmsRichText } from "@/shared/ui/cms-rich-text";
import { ProductCard } from "@/shared/ui/product-card";

type BlogPostProps = { params: Promise<{ slug: string }> };

async function BlogPostContent({ params }: BlogPostProps) {
  const { slug } = await params;
  const [article, products] = await Promise.all([
    getArticle(slug).catch(() => null),
    getCatalog({ page: 1, pageSize: 4 }).then((result) => result.items).catch(() => []),
  ]);

  if (!article) notFound();

  return (
    <article className="bg-background pb-20 pt-28 md:pt-32">
      <div className="site-container">
        <Link className="inline-flex min-h-11 items-center gap-2 rounded-xl border bg-background px-4 text-sm font-black text-accent" href="/blogs">بازگشت به مجله<ArrowLeftIcon className="size-4 rotate-180" /></Link>
        <header className="grid gap-8 py-9 md:grid-cols-[1.15fr_.75fr] md:items-center md:gap-12">
          <div>
            <div className="flex flex-wrap items-center gap-3 text-xs font-black"><span className="rounded-full bg-accent/8 px-3 py-1.5 text-accent">{article.category.title}</span><time className="text-foreground/60">{formatDate(article.publishedAt)}</time></div>
            <h1 className="mt-5 text-[clamp(2rem,5vw,4rem)] font-black leading-[1.5] text-balance">{article.title}</h1>
            <p className="mt-5 max-w-3xl text-base leading-9 text-foreground/58 md:text-lg">{article.excerpt}</p>
            {article.author ? <div className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-foreground/60"><UserIcon className="size-5 text-accent" /><span>نویسنده:</span><strong className="text-foreground">{article.author.displayName}</strong></div> : null}
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-overlay shadow-[0_20px_60px_rgb(20_28_105_/_0.12)]">
            <CdnImage
              alt={article.featuredImage?.alt ?? article.title}
              className="object-cover"
              fallbackType="article"
              fill
              media={article.featuredImage}
              preload
              sizes="(max-width: 767px) 100vw, 38vw"
              variant="large"
            />
          </div>
        </header>

        <div className="border-t py-10 md:py-16"><div className="rich-text mx-auto max-w-[44rem] text-base md:text-[1.0625rem]"><CmsRichText data={article.content} /></div></div>

        {products.length > 0 ? (
          <section className="mt-10 border-t pt-12"><div className="mb-8 flex items-end justify-between"><div><span className="text-sm font-black text-accent">از فروشگاه</span><h2 className="mt-1 text-2xl font-black md:text-4xl">محصولات تازه</h2></div><Link className="font-black text-accent" href="/shop">همه محصولات</Link></div><div className="hide-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-4 md:mx-0 md:grid md:grid-cols-2 md:px-0 lg:grid-cols-4">{products.map((product) => <div key={String(product.id)} className="relative w-[78vw] max-w-[20rem] shrink-0 md:w-auto md:max-w-none"><ProductCard product={product} titleAs="h3" /></div>)}</div></section>
        ) : null}
      </div>
    </article>
  );
}

export function BlogPostPage(props: BlogPostProps) {
  return <Suspense fallback={<div className="site-container min-h-[70svh] pt-32"><div className="h-96 animate-pulse rounded-3xl bg-overlay" /></div>}><BlogPostContent {...props} /></Suspense>;
}
