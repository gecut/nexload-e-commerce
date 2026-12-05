import type { Metadata } from "next";
import type { ReactNode } from "react";

import { Suspense } from "react";

import { ProfileShell } from "@/modules/profile";
import { requireSession } from "@/shared/lib/session.server";
import { RouteLoading } from "@/shared/ui/route-loading";

export const metadata: Metadata = {
  robots: { follow: false, index: false, },
  title: "حساب کاربری",
};

// A layout cannot read the pathname, so it returns to /profile; each page also gates with its own path.
async function SignedInProfile({ children }: { children: ReactNode }) {
  await requireSession("/profile");

  return <ProfileShell>{children}</ProfileShell>;
}

export default function ProfileLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<RouteLoading />}>
      <SignedInProfile>{children}</SignedInProfile>
    </Suspense>
  );
}
