import type { Metadata } from "next";

import { ProfileShell } from "@/modules/profile";

export const metadata: Metadata = {
  robots: { follow: false, index: false, },
  title: "حساب کاربری",
};

export default function ProfileLayout({ children }: { children: React.ReactNode }) {
  return <ProfileShell>{children}</ProfileShell>;
}
