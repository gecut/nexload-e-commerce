"use client";

import { useEffect } from "react";

import { PathnameBoundary } from "@/shared/ui";

type CartFirstLoadProps = { load: () => void };

function LoadOnMount({ load }: CartFirstLoadProps) {
  useEffect(load, [load]);

  return null;
}

/** Loads the cart once the page is alive, on every page but the cart, which brings it along (`CartSeed`). */
export function CartFirstLoad({ load }: CartFirstLoadProps) {
  return (
    <PathnameBoundary>
      {(pathname) => (pathname === null || pathname === "/cart" ? null : <LoadOnMount load={load} />)}
    </PathnameBoundary>
  );
}
