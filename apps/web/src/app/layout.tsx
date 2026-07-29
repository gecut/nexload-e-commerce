import localFont from "next/font/local";
import Link from "next/link";

import "@/styles/globals.css";

import type { Metadata } from "next";

const peyda = localFont({
  display: "swap",
  src: "../../public/fonts/peyda-400-regular.woff2",
  variable: "--font-sans",
});

export const metadata: Metadata = {
  description: "فروشگاه مرجع نکسلود",
  title: { default: "فروشگاه نکسلود", template: "%s | فروشگاه نکسلود" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html dir="rtl" lang="fa-IR">
      <body className={`${peyda.variable} min-h-dvh bg-zinc-50 font-sans text-zinc-950`}>
        <header className="border-b bg-white">
          <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
            <Link className="text-xl font-bold" href="/">نکسلود</Link>
            <div className="flex gap-5 text-sm">
              <Link href="/shop">فروشگاه</Link>
              <Link href="/profile">حساب کاربری</Link>
              <Link href="/checkout">تسویه حساب</Link>
            </div>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-7xl px-4 py-10">{children}</main>
      </body>
    </html>
  );
}
