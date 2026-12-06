import type { Media } from "../../generated/payload-types";

import { cmsEnv } from "../../shared/lib/env.constants";

function mediaFileUrl(filename: string, requestURL?: string): string;
function mediaFileUrl(filename: string | null | undefined, requestURL?: string): string | null;
function mediaFileUrl(filename: string | null | undefined, requestURL?: string): string | null {
  if (!filename) return null;
  const baseUrl = cmsEnv.cdnUrl || requestURL;

  if (!baseUrl) throw new TypeError("CMS operation request URL or CDN_URL is unavailable.");

  return new URL(`/media/${encodeURIComponent(filename)}`, baseUrl).toString();
}

export function toMedia(media: Media | number | null | undefined, requestURL?: string) {
  if (!media || typeof media === "number" || !media.filename) return null;

  return {
    alt: media.alt,
    cardUrl: mediaFileUrl(media.sizes?.card?.filename, requestURL),
    height: media.height ?? null,
    id: media.id,
    largeUrl: mediaFileUrl(media.sizes?.large?.filename, requestURL),
    thumbnailUrl: mediaFileUrl(media.sizes?.thumbnail?.filename, requestURL),
    url: mediaFileUrl(media.filename, requestURL),
    width: media.width ?? null,
  };
}
