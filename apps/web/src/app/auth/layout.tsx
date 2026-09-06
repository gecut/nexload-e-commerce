import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: { follow: false, index: false, },
  title: "ورود یا ثبت‌نام",
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return children;
}
