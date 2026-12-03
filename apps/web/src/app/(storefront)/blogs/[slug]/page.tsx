import type { Metadata } from "next";

import { Suspense } from "react";

import { BlogPostPage } from "@/modules/blog/server";
import { getArticle } from "@/modules/content/server";
import { articleSeo, getSeoSite } from "@/shared/lib/seo.server";
import { JsonLdScript } from "@/shared/ui/json-ld-script";

type BlogRouteProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: BlogRouteProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticle(slug).catch(() => null);

  if (!article) return {};

  return articleSeo(article, await getSeoSite()).metadata;
}

export default function BlogRoute(props: BlogRouteProps) {
  return (
    <>
      <Suspense fallback={null}>
        <JsonLdScript
          load={async () => {
            const { slug } = await props.params;

            return articleSeo(await getArticle(slug), await getSeoSite()).jsonLd;
          }}
        />
      </Suspense>
      <BlogPostPage {...props} />
    </>
  );
}
