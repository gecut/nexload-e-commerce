import type { ReactNode } from "react";

import { Suspense } from "react";

import { PersianLocaleProvider, RouteLoading } from "@/shared/ui";

/** The pages that are printed: no header, footer or account navigation around the document. */
export function PrintRouteLayout({ children }: { children: ReactNode }) {
  return (
    <PersianLocaleProvider>
      <main>
        <Suspense fallback={<RouteLoading />}>{children}</Suspense>
      </main>
    </PersianLocaleProvider>
  );
}
