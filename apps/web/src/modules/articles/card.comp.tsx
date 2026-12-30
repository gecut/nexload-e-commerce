import { formatDate } from "@/shared/lib";
import { CdnImage, IntentLink, type MediaLike } from "@/shared/ui";

type ArticleCard = {
  category: { title: string };
  excerpt: string;
  featuredImage: MediaLike | null;
  id: number | string;
  publishedAt: string | null;
  slug: string;
  title: string;
};

type BlogCardProps = {
  article: ArticleCard;
  /** The editor's pick at the head of the index: image beside the text from md, a larger title, and the LCP image. */
  featured?: boolean;
  titleAs?: "h2" | "h3";
};

/**
 * An article in a grid, a row or the featured slot. Card geometry from the design system: padding
 * and radii follow the card's own width (`card-fluid`), the muted surface deepens on pointer hover,
 * and the title link stretches over the whole card, so there is no separate «read more» link.
 */
export function BlogCard({
  article,
  featured = false,
  titleAs: Title = "h3",
}: BlogCardProps) {
  return (
    // The wrapper is the size container, so padding and radii follow the card's width wherever it sits.
    <div className="@container h-full">
      <article
        className={`group bg-surface-secondary/40 pointer-fine:hover:bg-surface-secondary card-fluid duration-base ease-standard relative flex h-full flex-col transition-colors ${featured ? "md:grid md:grid-cols-2 md:items-center md:gap-8" : ""}`}
      >
        <div className="bg-surface radius-inner relative aspect-16/10 overflow-hidden">
          <CdnImage
            alt={article.featuredImage?.alt ?? article.title}
            className="object-cover"
            fallbackType="article"
            fill
            media={article.featuredImage}
            preload={featured}
            sizes={
              featured
                ? "(max-width: 767px) 100vw, 45vw"
                : "(max-width: 767px) 100vw, (max-width: 1279px) 50vw, 33vw"
            }
            variant={featured ? "large" : "card"}
          />
        </div>
        <div
          className={`flex flex-1 flex-col ${featured ? "card-fluid-gap md:pt-0" : "card-fluid-gap"}`}
        >
          <p className="type-label text-muted flex flex-wrap items-center gap-x-2">
            {featured ? (
              <>
                <span className="text-accent font-semibold">
                  پیشنهاد سردبیر
                </span>
                <span aria-hidden="true">·</span>
              </>
            ) : null}
            <span>{article.category.title}</span>
            {article.publishedAt ? (
              <>
                <span aria-hidden="true">·</span>
                <time dateTime={article.publishedAt}>
                  {formatDate(article.publishedAt)}
                </time>
              </>
            ) : null}
          </p>
          <Title
            className={`mt-2 font-semibold text-balance ${featured ? "type-section-title line-clamp-3" : "type-body line-clamp-2 leading-6"}`}
          >
            <IntentLink
              className="group-hover:text-accent duration-fast ease-standard after:radius-outer focus-visible:after:outline-accent transition-colors after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2"
              href={`/blogs/${article.slug}`}
              idle="frame"
            >
              {article.title}
            </IntentLink>
          </Title>
          <p
            className={`text-muted mt-2 ${featured ? "type-body line-clamp-3" : "type-caption line-clamp-2"}`}
          >
            {article.excerpt}
          </p>
        </div>
      </article>
    </div>
  );
}
