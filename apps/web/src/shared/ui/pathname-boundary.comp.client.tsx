"use client";

import { usePathname } from "next/navigation";
import { type ReactNode, Suspense } from "react";

export type PathnameBoundaryProps = {
  /** Gets the address of the page, or `null` in the shell that every address of a route shares. */
  children: (pathname: string | null) => ReactNode;
};

function KnownPathname({ children }: PathnameBoundaryProps) {
  return children(usePathname());
}

/**
 * The only way for the frame of the storefront to read the address of the page. `usePathname()` suspends in the
 * prerendered shell of a route with an unknown parameter, and everything up to the next `<Suspense>` leaves that shell
 * with it. Here the same content stands in the shell without the address, and gets it right after.
 * Nothing below may call `usePathname()` itself: hand the value down.
 */
export function PathnameBoundary({ children }: PathnameBoundaryProps) {
  return (
    <Suspense fallback={children(null)}>
      <KnownPathname>{children}</KnownPathname>
    </Suspense>
  );
}
