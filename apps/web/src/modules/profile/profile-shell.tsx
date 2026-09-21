"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  ["نمای کلی", "/profile"],
  ["سفارش‌ها", "/profile/orders"],
  ["نشانی‌ها", "/profile/addresses"],
  ["علاقه‌مندی‌ها", "/profile/wish-list"],
  ["اعلان‌ها", "/profile/notifications"],
] as const;

export function ProfileShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="bg-background-secondary pb-20 pt-24 md:pt-28">
      <div className="site-container grid items-start gap-6 lg:grid-cols-[15rem_1fr]">
        <aside className="rounded-2xl bg-surface p-3 text-surface-foreground shadow-none">
          <h2 className="px-3 py-2 text-base font-black">حساب کاربری</h2>
          <nav aria-label="بخش‌های حساب" className="hide-scrollbar mt-2 flex gap-1 overflow-x-auto lg:grid lg:overflow-visible">
            {links.map(([label, href]) => <Link key={href} aria-current={pathname === href || (href !== "/profile" && pathname.startsWith(`${href}/`)) ? "page" : undefined} className="shrink-0 rounded-lg px-3 py-2.5 text-sm font-bold text-muted transition-colors hover:bg-surface-secondary hover:text-surface-foreground aria-[current=page]:bg-accent/10 aria-[current=page]:text-accent" href={href}>{label}</Link>)}
          </nav>
          <Link className="mt-3 block rounded-lg border border-border px-3 py-2.5 text-center text-sm font-bold" href="/shop">بازگشت به فروشگاه</Link>
        </aside>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
