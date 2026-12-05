import Link from "next/link";

export default function NotFound() {
  return (
    <div className="site-container grid page-state-min-height place-items-center pt-header-clear">
      <section className="max-w-xl text-center"><span className="type-page-title text-accent">۴۰۴</span><h1 className="mt-3 type-display">این صفحه پیدا نشد</h1><p className="mt-4 type-body text-muted">ممکن است نشانی تغییر کرده باشد یا محتوا دیگر منتشر نشده باشد.</p><div className="mt-7 flex flex-wrap justify-center gap-inline"><Link className="inline-flex min-h-control-lg items-center rounded-control bg-accent px-6 font-semibold text-background" href="/shop">مشاهده فروشگاه</Link><Link className="inline-flex min-h-control-lg items-center rounded-control border px-6 font-semibold" href="/">صفحه اصلی</Link></div></section>
    </div>
  );
}
