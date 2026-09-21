import Link from "next/link";

import { defaultStoreName } from "@/shared/config/site";

type AuthShellProps = {
  children: React.ReactNode
  description: string
  title: string
};

export function AuthShell({ children, description, title }: AuthShellProps) {
  return (
    <main className="min-h-dvh bg-background px-4 py-5 sm:px-6 sm:py-8" id="main-content">
      <div className="mx-auto grid w-full max-w-md gap-8">
        <header className="flex items-center justify-between gap-4">
          <Link aria-label="بازگشت به صفحه اصلی" className="inline-flex items-center" href="/">
            <span className="text-lg font-black text-foreground">{defaultStoreName}</span>
          </Link>
          <Link className="text-sm font-bold text-muted transition-colors hover:text-accent" href="/">
            بازگشت به فروشگاه
          </Link>
        </header>
        <section aria-labelledby="auth-title" className="rounded-2xl border border-border bg-surface p-5 shadow-[0_18px_48px_rgb(25_31_103_/_0.08)] sm:p-7">
          <div className="grid gap-2">
            <h1 className="text-2xl font-black tracking-tight text-surface-foreground sm:text-3xl" id="auth-title">
              {title}
            </h1>
            <p className="text-sm leading-7 text-muted">{description}</p>
          </div>
          <div className="mt-7">{children}</div>
        </section>
      </div>
    </main>
  );
}
