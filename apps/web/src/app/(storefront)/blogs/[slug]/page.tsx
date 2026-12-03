import type { Metadata } from "next";

import { BlogPostPage } from "@/modules/blog/server";
import { getArticle } from "@/modules/content/server";

type BlogRouteProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: BlogRouteProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticle(slug).catch(() => null);

  if (!article) return {};
  const description = article.seoDescription || article.excerpt;
  const title = article.seoTitle || article.title;

  return {
    alternates: { canonical: `/blogs/${article.slug}`, },
    description,
    openGraph: {
      description,
      images: article.featuredImage ? [{ alt: article.featuredImage.alt, url: article.featuredImage.url, }] : undefined,
      title,
      type: "article",
      url: `/blogs/${article.slug}`,
    },
    title,
    twitter: {
      card: article.featuredImage ? "summary_large_image" : "summary",
      description,
      images: article.featuredImage ? [article.featuredImage.url] : undefined,
      title,
    },
  };
}

export default BlogPostPage;
