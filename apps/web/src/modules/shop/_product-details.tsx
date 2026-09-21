import { CmsRichText } from "@/shared/ui/cms-rich-text";

import type { AwaitedProduct } from "./types";

type ProductDetailsProps = { product: AwaitedProduct };

export function ProductDetails({ product }: ProductDetailsProps) {
  return (
    <section
      aria-label="درباره محصول"
      className="mt-10 grid gap-8 border-t py-10 md:mt-14 md:py-14 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-12"
    >
      <div className="min-w-0">
        <h2 className="text-xl font-bold">توضیحات محصول</h2>
        {product.description ? (
          <div className="rich-text mt-4 overflow-x-auto wrap-anywhere">
            <CmsRichText data={product.description} />
          </div>
        ) : (
          <p className="text-muted mt-4 text-sm leading-7">
            توضیح تکمیلی برای این محصول ثبت نشده است.
          </p>
        )}
      </div>
      <div className="min-w-0">
        <h2 className="text-xl font-bold">مشخصات عرضه</h2>
        <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
          <div className="bg-surface-secondary rounded-xl p-4">
            <dt className="text-muted shrink-0">تعداد مدل‌ها</dt>
            <dd className="font-bold">
              {product.variants.length.toLocaleString("fa-IR")}
            </dd>
          </div>
          <div className="bg-surface-secondary rounded-xl p-4">
            <dt className="text-muted shrink-0">دسته‌بندی</dt>
            <dd className="text-end leading-7 wrap-anywhere">
              {product.categories.map((item) => item.title).join("، ") ||
                "ثبت نشده"}
            </dd>
          </div>
          <div className="bg-surface-secondary rounded-xl p-4">
            <dt className="text-muted shrink-0">قیمت</dt>
            <dd className="text-end leading-7">براساس مدل و تعداد انتخابی</dd>
          </div>
        </dl>
        {product.tags.length > 0 ? (
          <ul
            aria-label="ویژگی‌های محصول"
            className="mt-5 flex flex-wrap gap-2"
          >
            {product.tags.map((tag) => (
              <li
                key={String(tag.id)}
                className="rounded-field bg-surface-secondary max-w-full px-3 py-2 text-xs wrap-anywhere"
              >
                {tag.title}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
