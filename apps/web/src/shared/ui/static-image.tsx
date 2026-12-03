"use client";

import type { ImageProps } from "next/image";

import Image from "next/image";

import { assetVariants } from "@/shared/config/static-assets";

export function StaticImage(props: ImageProps) {
  const variants = typeof props.src === "string" ? assetVariants(props.src) : undefined;

  const largest = variants?.at(-1);

  if (!variants || !largest) throw new Error(`Static image is missing from the asset manifest: ${String(props.src)}`);
  const loader: NonNullable<ImageProps["loader"]> = ({ width }) =>
    (variants.find((variant) => variant.width >= width) ?? largest).url;

  return <Image {...props} loader={loader} unoptimized={variants.length === 1} />;
}
