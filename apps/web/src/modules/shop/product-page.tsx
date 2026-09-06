import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";


import { getCatalog, getProduct } from "./catalog.server";
import { ProductGallery } from "./product-gallery";
import { ProductPurchasePanel } from "./product-purchase-panel";

import { ProductReviews } from "@/modules/reviews";
import { CmsRichText } from "@/shared/ui/cms-rich-text";
import { BagIcon, CheckIcon, StarIcon } from "@/shared/ui/icons";
import { ProductCard } from "@/shared/ui/product-card";

type ProductPageProps = {
  params: Promise<{ slug: string }>
};

async function ProductContent({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProduct(slug).catch(() => null);
  if (!product) notFound();
  const category = product.categories[0];
  const related = category
    ? await getCatalog({ category: category.slug, page: 1, pageSize: 5, }).then((result) => result.items.filter((item) => item.id !== product.id).slice(0, 4)).catch(() => [])
    : [];

  return (
    <article className="pb-10 pt-28 md:pt-32">
      <section className="site-container">
        <nav aria-label="مسیر صفحه" className="hide-scrollbar mb-7 flex items-center gap-2 overflow-x-auto whitespace-nowrap text-xs text-foreground/60">
          <Link className="hover:text-accent" href="/">خانه</Link><span>/</span>
          <Link className="hover:text-accent" href="/shop">فروشگاه</Link><span>/</span>
          {category ? <><Link className="hover:text-accent" href={`/shop/c/${category.slug}`}>{category.title}</Link><span>/</span></> : null}
          <strong className="text-foreground">{product.title}</strong>
        </nav>

        <div className="grid items-start gap-9 lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)] lg:gap-14">
          <div className="lg:sticky lg:top-28"><ProductGallery gallery={product.gallery} /></div>
          <ProductPurchasePanel product={product} />
        </div>

        <div className="mt-10 grid gap-3 sm:grid-cols-3">
          {[
            ["موجودی واقعی", "تعداد قابل خرید بر اساس موجودی ثبت‌شده فروشگاه است."],
            ["قیمت تعدادی شفاف", "قیمت هر پله از موتور قیمت‌گذاری اصلی محاسبه می‌شود."],
            ["پرداخت امن", "ثبت سفارش و پرداخت با شناسه یکتا و قابل پیگیری انجام می‌شود."],
          ].map(([title, description]) => (
            <div key={title} className="flex gap-3 rounded-2xl border bg-background p-4 shadow-[0_8px_25px_rgb(20_28_105_/_0.035)]">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent/8 text-accent"><CheckIcon className="size-5" /></span>
              <div><h2 className="text-sm font-black">{title}</h2><p className="mt-1 text-xs leading-6 text-foreground/60">{description}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-14 bg-surface-secondary py-14 md:mt-20 md:py-20">
        <div className="site-container grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
          <div className="rounded-3xl border bg-background p-6 shadow-[0_18px_55px_rgb(20_28_105_/_0.05)] md:p-8">
            <span className="inline-flex items-center gap-2 text-sm font-black text-accent"><StarIcon className="size-5" />درباره محصول</span>
            <h2 className="mt-3 text-2xl font-black md:text-3xl">توضیحات کامل</h2>
            {product.description ? (
              <div className="rich-text mt-5"><CmsRichText data={product.description} /></div>
            ) : <p className="mt-5 text-sm leading-8 text-foreground/60">توضیح تکمیلی برای این محصول ثبت نشده است.</p>}
          </div>
          <div className="rounded-3xl border bg-background p-6 shadow-[0_18px_55px_rgb(20_28_105_/_0.05)] md:p-8">
            <div className="flex items-center gap-2 text-accent"><BagIcon className="size-6" /><h2 className="text-2xl font-black text-foreground">مشخصات عرضه</h2></div>
            <dl className="mt-6 grid gap-3 text-sm">
              <div className="flex justify-between gap-5 border-b pb-3"><dt className="text-foreground/60">تعداد مدل‌ها</dt><dd className="font-black">{product.variants.length.toLocaleString("fa-IR")}</dd></div>
              <div className="flex justify-between gap-5 border-b pb-3"><dt className="text-foreground/60">دسته‌بندی</dt><dd className="text-end font-black">{product.categories.map((item) => item.title).join("، ") || "-"}</dd></div>
              <div className="flex justify-between gap-5 border-b pb-3"><dt className="text-foreground/60">بازه قیمت</dt><dd className="text-end font-black">قیمت براساس مدل و تعداد</dd></div>
            </dl>
            {product.tags.length > 0 ? (
              <div className="mt-6 flex flex-wrap gap-2">{product.tags.map((tag) => <span key={String(tag.id)} className="rounded-full bg-overlay px-3 py-1.5 text-xs font-bold">#{tag.title}</span>)}</div>
            ) : null}
          </div>
        </div>
      </section>

      <section className="site-container py-14 md:py-20"><ProductReviews productId={product.id} /></section>

      {related.length > 0 ? (
        <section className="site-container pb-14 md:pb-20">
          <div className="mb-7 flex items-end justify-between"><div><span className="text-sm font-black text-accent">برای ادامه خرید</span><h2 className="mt-1 text-2xl font-black md:text-4xl">محصولات مرتبط</h2></div><Link className="text-sm font-black text-accent" href={category ? `/shop/c/${category.slug}` : "/shop"}>مشاهده همه</Link></div>
          <div className="hide-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-4 md:mx-0 md:grid md:grid-cols-2 md:px-0 lg:grid-cols-4">
            {related.map((item) => <div key={String(item.id)} className="w-[78vw] max-w-[20rem] shrink-0 snap-start md:w-auto md:max-w-none"><ProductCard product={item} titleAs="h3" /></div>)}
          </div>
        </section>
      ) : null}
    </article>
  );
}

export function ProductPage(props: ProductPageProps) {
  return <Suspense fallback={<div className="site-container min-h-[65dvh] pt-32"><div className="h-[32rem] animate-pulse rounded-3xl bg-overlay" /></div>}><ProductContent {...props} /></Suspense>;
}
