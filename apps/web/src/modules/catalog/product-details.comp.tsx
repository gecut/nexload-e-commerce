import type { ReactNode } from "react";

import Link from "next/link";
import { Fragment } from "react";

import { catalogResultsHref, formatNumber } from "@/shared/lib";
import { CmsRichText, CodeText } from "@/shared/ui";

import type { AwaitedProduct } from "./awaited.types";

export type ProductDetailsProps = {
  /** Store-wide size and care guidance, one paragraph per entry; empty hides the section. */
  careGuide: readonly string[];
  product: AwaitedProduct;
};

/** Tags shown before the rest fold behind a native disclosure. */
const visibleTagCount = 8;

const linkClassName =
  "text-foreground pointer-fine:hover:text-accent transition-colors duration-fast ease-standard";

type SpecRowProps = { children: ReactNode; label: string };

function SpecRow({ children, label }: SpecRowProps) {
  return (
    <div className="grid grid-cols-[5rem_1fr] gap-4 sm:grid-cols-[7rem_1fr]">
      <dt className="text-muted">{label}</dt>
      <dd className="text-foreground min-w-0 wrap-anywhere">{children}</dd>
    </div>
  );
}

type TagLinksProps = { tags: AwaitedProduct["tags"] };

function TagLinks({ tags }: TagLinksProps) {
  return tags.map((tag, index) => (
    <Fragment key={String(tag.id)}>
      {index > 0 ? "، " : null}
      <Link className={linkClassName} href={catalogResultsHref({ tag: tag.slug })}>
        {tag.title}
      </Link>
    </Fragment>
  ));
}

/**
 * The reading half of the page: the description beside the specifications and the care guide.
 * No tabs and no cards: titled sections in open space, on the same twelve columns as the
 * gallery and buy column above. Every value comes from the product or the store settings.
 */
export function ProductDetails({ careGuide, product }: ProductDetailsProps) {
  const skus = product.variants.map((variant) => variant.sku).filter(Boolean);
  const shownTags = product.tags.slice(0, visibleTagCount);
  const foldedTags = product.tags.slice(visibleTagCount);

  return (
    <div className="mt-section gap-block grid items-start lg:grid-cols-12">
      {product.description ? (
        <section aria-labelledby="product-description-title" className="min-w-0 lg:col-span-6">
          <h2 className="type-section-title text-foreground" id="product-description-title">
            توضیحات
          </h2>
          <div className="rich-text text-foreground type-body mt-4 max-w-prose *:first:mt-0 overflow-x-auto wrap-anywhere">
            <CmsRichText data={product.description} />
          </div>
        </section>
      ) : null}

      <div className="gap-block grid min-w-0 lg:col-span-6">
        <section aria-labelledby="product-specs-title">
          <h2 className="type-section-title text-foreground" id="product-specs-title">
            مشخصات
          </h2>
          {/* Flat language: space separates the rows, not hairlines. */}
          <dl className="type-body mt-4 grid gap-3">
            {product.brand ? (
              <SpecRow label="برند">
                <Link className={linkClassName} href={catalogResultsHref({ brand: product.brand.slug })}>
                  {product.brand.title}
                </Link>
              </SpecRow>
            ) : null}
            {skus.length > 0 ? (
              <SpecRow label="کد">
                <CodeText>{skus.join(" / ")}</CodeText>
              </SpecRow>
            ) : null}
            <SpecRow label="مدل‌ها">
              {product.variants.map((variant) => variant.title).join("، ")}
            </SpecRow>
            {product.categories.length > 0 ? (
              <SpecRow label="دسته">
                {product.categories.map((category, index) => (
                  <Fragment key={String(category.id)}>
                    {index > 0 ? "، " : null}
                    <Link className={linkClassName} href={`/shop/c/${category.slug}`}>
                      {category.title}
                    </Link>
                  </Fragment>
                ))}
              </SpecRow>
            ) : null}
            {product.tags.length > 0 ? (
              <SpecRow label="برچسب‌ها">
                <TagLinks tags={shownTags} />
                {foldedTags.length > 0 ? (
                  <details className="group mt-1">
                    <summary className="text-accent type-caption cursor-pointer list-none font-semibold group-open:hidden">
                      {`و ${formatNumber(foldedTags.length)} برچسب دیگر`}
                    </summary>
                    <TagLinks tags={foldedTags} />
                  </details>
                ) : null}
              </SpecRow>
            ) : null}
          </dl>
        </section>

        {careGuide.length > 0 ? (
          <section aria-labelledby="product-care-title">
            <h2 className="type-section-title text-foreground" id="product-care-title">
              سایز و نگهداری
            </h2>
            <div className="text-muted type-body mt-4 grid max-w-prose gap-3">
              {careGuide.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
