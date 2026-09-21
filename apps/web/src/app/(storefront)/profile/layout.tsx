import { ProfileShell } from "@/modules/profile";

import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: { follow: false, index: false, },
  title: "حساب کاربری",
};

export default function ProfileLayout({ children }: { children: React.ReactNode }) {
  return <ProfileShell>{children}</ProfileShell>;
}
