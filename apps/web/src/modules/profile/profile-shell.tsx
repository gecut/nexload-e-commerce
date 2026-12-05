"use client";

import { Card } from "@heroui/react";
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
    <div className="bg-background-secondary/40 pb-section pt-header-clear">
      <div className="site-container grid grid-cols-1 items-start gap-6 lg:grid-cols-[16rem_1fr]">
        <aside>
          <Card className="p-3">
            <Card.Header className="px-3 pb-2 pt-1">
              <Card.Title className="type-body font-semibold">حساب کاربری</Card.Title>
            </Card.Header>
            <Card.Content className="space-y-3 p-0">
              <nav aria-label="بخش‌های حساب" className="hide-scrollbar flex gap-1 overflow-x-auto lg:grid lg:overflow-visible">
                {links.map(([label, href]) => {
                  const isActive =
                    pathname === href || (href !== "/profile" && pathname.startsWith(`${href}/`));

                  return (
                    <Link
                      key={href}
                      aria-current={isActive ? "page" : undefined}
                      className={`shrink-0 rounded-control px-3 py-2.5 type-body font-semibold transition-colors ${
                        isActive
                          ? "bg-accent/10 text-accent"
                          : "text-muted hover:bg-surface-secondary hover:text-foreground"
                      }`}
                      href={href}
                    >
                      {label}
                    </Link>
                  );
                })}
              </nav>

              <div className="pt-2">
                <Link
                  className="block rounded-control border border-border px-3 py-2.5 text-center type-body font-semibold text-muted transition-colors hover:border-foreground hover:text-foreground"
                  href="/shop"
                >
                  بازگشت به فروشگاه
                </Link>
              </div>
            </Card.Content>
          </Card>
        </aside>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
