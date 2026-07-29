import { Vazirmatn } from "next/font/google";

import "./globals.css";

const fontSans = Vazirmatn({
  variable: "--font-sans",
  preload: true,
  subsets: ["arabic"],
});

export const metadata = {
  title: "Nexload Commerce CMS",
  description: "مدیریت فروشگاه",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html className={fontSans.variable} dir="rtl" lang="fa-IR">
      <body className={fontSans.className}>{children}</body>
    </html>
  );
}
