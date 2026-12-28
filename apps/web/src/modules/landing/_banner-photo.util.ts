/** The widest `large` copy the CMS makes of a photo (media collection, image sizes). */
const largeWidthPx = 1280;

type BannerSource = { largeUrl?: null | string; url: string };

/** The file for a slot of this many pixels: the `large` copy when it is wide enough, else the stored original. */
export function bannerPhotoUrl({ largeUrl, url }: BannerSource, width: number): string {
  return largeUrl && width <= largeWidthPx ? largeUrl : url;
}
