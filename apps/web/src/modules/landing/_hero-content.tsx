import { buttonVariants } from "@heroui/styles";
import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";

import { BRAND_NAME } from "@/shared/config/labels";


export function HeroContent() {
  return (
    <div className="order-1 flex w-full flex-col items-center text-center md:hero-content-width md:items-start md:text-start">
      <div className="relative mt-4">
        <h1 className="type-display font-semibold tracking-wide text-balance">
          {BRAND_NAME}
          <br />
          مدل مناسب را پیدا کن؛
          <br />
          تکی یا تعدادی، با قیمت روشن.
        </h1>
      </div>

      <p className="text-surface-foreground mt-6 max-w-lg type-body opacity-70">
        موجودی واقعی و قیمت هر پله را ببین، انتخاب کن و سفارش را آنلاین پیگیری
        کن.
      </p>

      <div className="mt-4 flex flex-wrap justify-center gap-inline md:justify-start">
        <Link
          className={buttonVariants({
            size: "lg",
            variant: "primary",
            className: "h-14 px-6 shadow-raised",
          })}
          href="/shop"
        >
          مشاهده فروشگاه
          <ArrowLeftIcon className="size-6" />
        </Link>

        <Link
          className={buttonVariants({
            size: "lg",
            variant: "secondary",
            className: "h-14 px-6",
          })}
          href="/about-us"
        >
          آشنایی با ما
        </Link>
      </div>
    </div>
  );
}
