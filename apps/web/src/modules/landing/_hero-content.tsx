import { buttonVariants } from "@heroui/styles";
import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";


export function HeroContent() {
  return (
    <div className="order-1 flex w-full flex-col items-center text-center md:w-[53%] md:items-start md:text-start">
      <div className="relative mt-4">
        <h1 className="text-xl font-semibold tracking-wide text-balance md:text-2xl lg:text-3xl xl:text-4xl">
          کلاهت‌باکس
          <br />
          مدل مناسب را پیدا کن؛
          <br />
          تکی یا تعدادی، با قیمت روشن.
        </h1>
      </div>

      <p className="text-surface-foreground mt-6 max-w-lg text-sm leading-8 opacity-70 sm:text-base">
        موجودی واقعی و قیمت هر پله را ببین، انتخاب کن و سفارش را آنلاین پیگیری
        کن.
      </p>

      <div className="mt-4 flex flex-wrap justify-center gap-3 md:justify-start">
        <Link
          className={buttonVariants({
            size: "lg",
            variant: "primary",
            className: "h-14 px-6 shadow-accent/50 shadow-xl",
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
