import Link from "next/link";

export default function NotFound() {
  return (
    <div className="site-container grid min-h-[72svh] place-items-center pt-24">
      <section className="max-w-xl text-center"><span className="text-7xl font-black text-accent/18">۴۰۴</span><h1 className="mt-3 text-3xl font-black md:text-5xl">این صفحه پیدا نشد</h1><p className="mt-4 text-sm leading-8 text-foreground/60">ممکن است نشانی تغییر کرده باشد یا محتوا دیگر منتشر نشده باشد.</p><div className="mt-7 flex flex-wrap justify-center gap-3"><Link className="inline-flex min-h-13 items-center rounded-xl bg-accent px-6 font-black text-background" href="/shop">مشاهده فروشگاه</Link><Link className="inline-flex min-h-13 items-center rounded-xl border px-6 font-black" href="/">صفحه اصلی</Link></div></section>
    </div>
  );
}
