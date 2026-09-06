import Link from "next/link";

const links = [
  ["نمای کلی", "/profile"],
  ["سفارش‌ها", "/profile/orders"],
  ["نشانی‌ها", "/profile/addresses"],
  ["علاقه‌مندی‌ها", "/profile/wish-list"],
  ["اعلان‌ها", "/profile/notifications"],
] as const;

export function ProfileShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-background-secondary pb-20 pt-28 md:pt-32">
      <div className="site-container grid items-start gap-7 lg:grid-cols-[15rem_1fr]">
        <aside className="rounded-3xl bg-brand-ink p-4 text-background lg:sticky lg:top-28">
          <h2 className="px-3 py-3 text-lg font-black">حساب کاربری</h2>
          <nav aria-label="بخش‌های حساب" className="mt-2 grid gap-1">
            {links.map(([label, href]) => <Link key={href} className="rounded-xl px-3 py-3 text-sm font-bold text-background/72 transition-colors hover:bg-background/10 hover:text-background" href={href}>{label}</Link>)}
          </nav>
          <Link className="mt-3 block rounded-xl border border-background/15 px-3 py-3 text-center text-sm font-bold" href="/shop">بازگشت به فروشگاه</Link>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
