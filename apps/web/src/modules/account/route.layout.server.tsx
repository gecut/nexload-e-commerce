import type { Metadata } from "next";
import type { ReactNode } from "react";

import { ProfileShell } from "./shell.layout.client";

export const accountRouteMetadata: Metadata = {
  robots: { follow: false, index: false, },
  title: "حساب کاربری",
};

/**
 * The frame of the account, without a session check: it holds nothing of the customer, so it is there at once. Every page
 * calls `requireSession` with its own address (`route.layout.server.test.ts` holds them to it), and `proxy.ts` turns away
 * a visitor without a session cookie before any of this.
 */
export function AccountRouteLayout({ children }: { children: ReactNode }) {
  return <ProfileShell>{children}</ProfileShell>;
}
