import { UserCircle } from "@solar-icons/react-perf/category/users/Linear";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { getCatalog } from "@/modules/catalog/server";
import { getArticle } from "@/modules/content/server";
import { formatDate } from "@/shared/lib";
import {
  Breadcrumbs,
  CdnImage,
  CmsRichText,
  ProductCard,
  SectionHeader,
} from "@/shared/ui";

import { blogHref } from "./_search-params.util";

type BlogPostProps = { params: Promise<{ slug: string }> };

async function BlogPostContent({ params }: BlogPostProps) {
  const { slug } = await params;
  const article = await getArticle(slug);

  if (!article) notFound();
  // Not caught, as on the product page: a stored article must not lose its products to one failed read.
  const { items: products } = await getCatalog({ page: 1, pageSize: 4 });

  return (
    <article className="bg-background pb-section pt-header-clear">
      <div className="site-container">
        <Breadcrumbs
          items={[
            { label: "خانه", href: "/" },
            { label: "مجله", href: "/blogs" },
            ...(article.category.slug
              ? [
                  {
                    label: article.category.title,
                    href: blogHref({ category: article.category.slug, page: 1 }),
                  },
                ]
              : []),
            { label: article.title },
          ]}
        />
        <header className="gap-block grid py-9 md:grid-cols-[1.15fr_.75fr] md:items-center">
          <div>
            <p className="type-label text-muted flex flex-wrap items-center gap-x-2">
              <span className="text-accent font-semibold">
                {article.category.title}
              </span>
              {article.publishedAt ? (
                <>
                  <span aria-hidden="true">·</span>
                  <time dateTime={article.publishedAt}>
                    {formatDate(article.publishedAt)}
                  </time>
                </>
              ) : null}
            </p>
            <h1 className="type-page-title mt-4 font-semibold text-balance">
              {article.title}
            </h1>
            <p className="type-body text-muted mt-5 max-w-3xl">
              {article.excerpt}
            </p>
            {article.author ? (
              <div className="type-body text-muted mt-6 inline-flex items-center gap-2 font-semibold">
                <UserCircle className="text-accent size-5" />
                <span>نویسنده:</span>
                <strong className="text-foreground">
                  {article.author.displayName}
                </strong>
              </div>
            ) : null}
          </div>
          <div className="rounded-surface bg-overlay relative aspect-[4/3] overflow-hidden">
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

        <div className="py-section">
          <div className="rich-text type-body mx-auto max-w-176">
            <CmsRichText data={article.content} />
          </div>
        </div>

        {products.length > 0 ? (
          <section className="mt-10 pt-12">
            <SectionHeader
              actions={
                <Link
                  className="text-accent inline-flex min-h-11 items-center font-semibold"
                  href="/shop"
                >
                  همه محصولات
                </Link>
              }
              className="mb-8"
              title="محصولات تازه"
            />
            <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {products.map((product) => (
                <li key={String(product.id)}>
                  <ProductCard product={product} titleAs="h3" />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </article>
  );
}

export function BlogPostPage(props: BlogPostProps) {
  return (
    <Suspense
      fallback={
        <div className="site-container page-loading-min-height pt-header-clear">
          <div className="rounded-surface bg-overlay h-96 motion-safe:animate-pulse" />
        </div>
      }
    >
      <BlogPostContent {...props} />
    </Suspense>
  );
}
