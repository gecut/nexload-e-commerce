import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import Image from "next/image";
import Link from "next/link";

import { formatDate } from "@/shared/lib/format";

type ArticleCard = {
  category: { title: string }
  excerpt: string
  featuredImage: { alt: string; url: string } | null
  id: number | string
  publishedAt: string | null
  slug: string
  title: string
};

export function BlogCard({ article }: { article: ArticleCard }) {
  return (
    <article className="group h-full">
      <Link className="flex h-full flex-col rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent" href={`/blogs/${article.slug}`}>
        <div className="relative aspect-16/10 overflow-hidden rounded-2xl bg-surface-secondary shadow-xl">
          {article.featuredImage ? (
            <Image alt={article.featuredImage.alt} className="object-cover transition-transform duration-500 motion-reduce:transition-none motion-safe:group-hover:scale-[1.035]" fill sizes="(max-width: 767px) 100vw, 33vw" src={article.featuredImage.url} unoptimized />
          ) : <div className="absolute inset-0 grid place-items-center bg-surface text-5xl font-black text-surface-foreground/20">ک</div>}
        </div>
        <div className="flex flex-1 flex-col px-2 pt-4">
          <div className="flex items-center justify-between gap-3 text-xs font-bold"><span className="rounded-full bg-accent/8 px-3 py-1.5 text-accent">{article.category.title}</span><time className="text-foreground/60">{formatDate(article.publishedAt)}</time></div>
          <h3 className="mt-4 line-clamp-2 text-lg font-black leading-8">{article.title}</h3>
          <p className="mt-2 line-clamp-2 text-sm leading-7 text-foreground/60">{article.excerpt}</p>
          <span className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-black text-accent">مطالعه مقاله<ArrowLeftIcon className="size-4" /></span>
        </div>
      </Link>
    </article>
  );
}
