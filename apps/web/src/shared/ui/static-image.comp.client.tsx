"use client";

import type { ImageProps } from "next/image";

import Image from "next/image";

import { assetVariants } from "@/shared/lib";

export function StaticImage(props: ImageProps) {
  const variants =
    typeof props.src === "string" ? assetVariants(props.src) : undefined;

  const largest = variants?.at(-1);

  if (!variants || !largest)
    throw new Error(
      `Static image is missing from the asset manifest: ${String(props.src)}`,
    );
  const loader: NonNullable<ImageProps["loader"]> = ({ width }) =>
    (variants.find((variant) => variant.width >= width) ?? largest).url;

  if (variants.length === 1) return <Image {...props} unoptimized />;

  // The loader picks a variant and ignores `src`, so `src` is only a key here. Its query keeps Next's dev check
  // ("loader does not implement width") from firing when the chosen variant is the original URL.
  return (
    <Image
      {...props}
      loader={loader}
      src={`${largest.url}?variants=${variants.length}`}
    />
  );
}
