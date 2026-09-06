import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: { follow: false, index: false, },
  title: "سبد خرید",
};

export { CartPage as default } from "@/modules/cart";
