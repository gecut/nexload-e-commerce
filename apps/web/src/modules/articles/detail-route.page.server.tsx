import type { Metadata } from "next";

import { Suspense } from "react";

import { getArticle, getStorefrontSeoSite } from "@/modules/content/server";
import { articleSeo, getSeoSite } from "@/shared/lib/server";
import { JsonLdScript } from "@/shared/ui/server";

import { BlogPostPage } from "./post.page.server";

type BlogRouteProps = { params: Promise<{ slug: string }> };

export async function generateArticleDetailRouteMetadata({
  params,
}: BlogRouteProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticle(slug).catch(() => null);

  if (!article) return {};

  // Metadata takes `getSeoSite` (no sameAs needed); the JSON-LD below takes `getStorefrontSeoSite` for the sameAs. Do not swap them.
  return articleSeo(article, await getSeoSite()).metadata;
}

export function ArticleDetailRoutePage(props: BlogRouteProps) {
  return (
    <>
      <Suspense fallback={null}>
        <JsonLdScript
          input={props.params}
          load={async ({ slug }) =>
            articleSeo(await getArticle(slug), await getStorefrontSeoSite()).jsonLd
          }
        />
      </Suspense>
      <BlogPostPage {...props} />
    </>
  );
}
