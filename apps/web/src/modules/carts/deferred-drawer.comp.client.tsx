"use client";

import dynamic from "next/dynamic";

import { useAfterLoad } from "@/shared/lib/client";

import { useCart } from "./cart.provider.client";

const CartDrawer = dynamic(() => import("./drawer.comp.client").then((module) => module.CartDrawer), { ssr: false });

/** The cart drawer, loaded after the page or with the first opening. */
export function DeferredCartDrawer() {
  const { isOpen } = useCart();
  const afterLoad = useAfterLoad();

  return afterLoad || isOpen ? <CartDrawer /> : null;
}
