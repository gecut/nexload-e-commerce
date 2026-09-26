"use client";

import Image from "next/image";

import { assetVariants } from "@/shared/config/static-assets";

import type { ImageProps } from "next/image";

export function StaticImage(props: ImageProps) {
  const variants = typeof props.src === "string" ? assetVariants(props.src) : undefined;
  if (!variants) throw new Error(`Static image is missing from the asset manifest: ${String(props.src)}`);
  const loader: NonNullable<ImageProps["loader"]> = ({ width }) =>
    (variants.find((variant) => variant.width >= width) ?? variants.at(-1)!).url;
  return <Image {...props} loader={loader} unoptimized={variants.length === 1} />;
}
