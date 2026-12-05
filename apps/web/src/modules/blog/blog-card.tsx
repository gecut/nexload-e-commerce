import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";

import { formatDate } from "@/shared/lib/format";
import { CdnImage, type MediaLike } from "@/shared/ui/cdn-image";

type ArticleCard = {
  category: { title: string }
  excerpt: string
  featuredImage: MediaLike | null
  id: number | string
  publishedAt: string | null
  slug: string
  title: string
};

export function BlogCard({ article }: { article: ArticleCard }) {
  return (
    <article className="group h-full">
      <Link className="flex h-full flex-col rounded-card focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent" href={`/blogs/${article.slug}`}>
        <div className="relative aspect-16/10 overflow-hidden rounded-card bg-surface-secondary shadow-raised">
          <CdnImage
            allowRetry={false}
            alt={article.featuredImage?.alt ?? article.title}
            className="object-cover transition-transform duration-slow motion-reduce:transition-none motion-safe:group-hover:scale-[1.035]"
            fallbackType="article"
            fill
            media={article.featuredImage}
            sizes="(max-width: 767px) 100vw, 33vw"
            variant="card"
          />
        </div>
        <div className="flex flex-1 flex-col px-2 pt-4">
          <div className="flex items-center justify-between gap-3 type-label"><span className="rounded-full bg-accent/8 px-3 py-1.5 text-accent">{article.category.title}</span><time className="text-muted">{formatDate(article.publishedAt)}</time></div>
          <h3 className="mt-4 line-clamp-2 type-section-title">{article.title}</h3>
          <p className="mt-2 line-clamp-2 type-body text-muted">{article.excerpt}</p>
          <span className="mt-auto inline-flex items-center gap-2 pt-5 type-body font-semibold text-accent">مطالعه مقاله<ArrowLeftIcon className="size-4" /></span>
        </div>
      </Link>
    </article>
  );
}
