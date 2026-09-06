import Image from "next/image";
import Link from "next/link";

import { siteAssets, storeDescription } from "@/shared/config/site";
import { MailIcon, PhoneIcon } from "@/shared/ui/icons";

type FooterProps = {
  storeName: string
  supportEmail: string | null
  supportPhone: string | null
};

const columns = [
  {
    heading: "فروشگاه",
    links: [
      ["همه محصولات", "/shop"],
      ["سبد خرید", "/cart"],
      ["علاقه‌مندی‌ها", "/profile/wish-list"],
      ["پیگیری سفارش‌ها", "/profile/orders"],
    ],
  },
  {
    heading: "کلاهت‌باکس",
    links: [
      ["درباره ما", "/about-us"],
      ["نمونه‌کارها", "/portfolio"],
      ["مجله", "/blogs"],
      ["همکاری با تأمین‌کنندگان", "/cooperation"],
    ],
  },
  {
    heading: "پشتیبانی",
    links: [
      ["تماس با ما", "/contact"],
      ["نشانی‌های من", "/profile/addresses"],
      ["اعلان‌ها", "/profile/notifications"],
      ["ورود یا ثبت‌نام", "/auth"],
    ],
  },
] as const;

export function Footer({ storeName, supportEmail, supportPhone }: FooterProps) {
  return (
    <footer className="relative mt-28 overflow-hidden bg-brand-ink px-5 text-background">
      <div aria-hidden="true" className="absolute inset-0 opacity-[0.045] [background-image:linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] [background-size:2rem_2rem]" />
      <div className="site-container relative py-16 md:py-24">
        <div className="grid gap-12 lg:grid-cols-[1.2fr_2fr] lg:gap-20">
          <div>
            <Link className="inline-flex items-center gap-3" href="/">
              <Image alt="" height={38} src={siteAssets.logo} width={38} />
              <span className="text-2xl font-black">{storeName}</span>
            </Link>
            <p className="mt-5 max-w-md text-sm leading-8 text-background/68 md:text-base">{storeDescription}</p>
            <div className="mt-7 grid gap-3 text-sm">
              {supportPhone ? (
                <a className="inline-flex w-fit items-center gap-2 font-bold" dir="ltr" href={`tel:${supportPhone}`}>
                  <PhoneIcon className="size-5" />{supportPhone}
                </a>
              ) : null}
              {supportEmail ? (
                <a className="inline-flex w-fit items-center gap-2 font-bold" dir="ltr" href={`mailto:${supportEmail}`}>
                  <MailIcon className="size-5" />{supportEmail}
                </a>
              ) : null}
            </div>
          </div>

          <div className="grid gap-10 sm:grid-cols-3">
            {columns.map((column) => (
              <div key={column.heading}>
                <h2 className="font-black text-background/65">/{column.heading}</h2>
                <ul className="mt-5 grid gap-3 text-sm">
                  {column.links.map(([label, href]) => (
                    <li key={href}>
                      <Link className="text-background/85 transition-colors hover:text-background" href={href}>{label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-3 border-t border-background/12 pt-7 text-center text-xs text-background/55 sm:flex-row sm:justify-between sm:text-start">
          <span>© {storeName}. همه حقوق محفوظ است.</span>
          <span>قیمت و موجودی نهایی در سبد خرید محاسبه می‌شود.</span>
        </div>
      </div>
    </footer>
  );
}
