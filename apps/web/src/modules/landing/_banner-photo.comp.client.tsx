"use client";

import Image from "next/image";
import { useState } from "react";

import { siteAssets } from "@/shared/lib";
import { StaticImage } from "@/shared/ui";

import type { LandingData } from "./_data.types";

import { bannerPhotoUrl } from "./_banner-photo.util";

export type BannerPhotoProps = {
  /** The photo of staff; null shows ours. */
  media: LandingData["home"]["bannerImage"];
  sizes: string;
};

/** The photo of the banner; it fills the 16:9 slot of its parent. A photo that does not load gives way to ours,
 * also when it failed before hydration: `next/image` asks for it once more then, because `onError` is set. */
export function BannerPhoto({ media, sizes }: BannerPhotoProps) {
  const [failedUrl, setFailedUrl] = useState<null | string>(null);

  if (media === null || media.url === failedUrl) {
    return (
      <StaticImage
        alt="کلاه‌هایی در رنگ‌ها و پارچه‌های گوناگون"
        className="object-cover"
        fill
        sizes={sizes}
        src={siteAssets.bannerDefault}
      />
    );
  }

  return (
    <Image
      alt={media.alt}
      className="object-cover"
      fill
      loader={({ width }) => bannerPhotoUrl(media, width)}
      onError={() => setFailedUrl(media.url)}
      sizes={sizes}
      src={media.url}
    />
  );
}
