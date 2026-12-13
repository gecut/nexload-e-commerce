import { brandAssets } from "@/shared/lib";

type BrandPlaceholderProps = {
  /** The missing image's alt text. Empty means the image is decorative. */
  alt: string;
};

/** The black SVG as a mask, so the mark takes the brand colour from the token, not from the file. */
function maskStyle(src: string): React.CSSProperties {
  const url = `url("${src}")`;

  return {
    maskImage: url,
    maskPosition: "center",
    maskRepeat: "no-repeat",
    maskSize: "contain",
    WebkitMaskImage: url,
    WebkitMaskPosition: "center",
    WebkitMaskRepeat: "no-repeat",
    WebkitMaskSize: "contain",
  };
}

/**
 * The stand-in for a product or article without a photo, built from the logo: a soft brand-navy
 * well with the cap-and-box mark and the wordmark under it, both in the brand navy. Sized from the
 * frame's own width (a size container), so it reads the same in a dense grid, a carousel slot or a
 * wide article header, in a square or a 16:10 frame. Flat: one tint, no edge, no shadow.
 */
export function BrandPlaceholder({ alt }: BrandPlaceholderProps) {
  const decorative = alt === "";

  return (
    <div
      aria-label={decorative ? undefined : alt}
      className="bg-accent/6 radius-inherit @container grid size-full place-items-center select-none"
      role={decorative ? undefined : "img"}
    >
      <div aria-hidden="true" className="flex w-2/5 max-w-48 flex-col items-center gap-2 @3xs:gap-3">
        <span
          className="bg-accent/25 block aspect-780/592 w-1/2"
          style={maskStyle(brandAssets.brandmarkBlack)}
        />
        <span
          className="bg-accent/25 block aspect-1227/169 w-full"
          style={maskStyle(brandAssets.wordmarkBlack)}
        />
      </div>
    </div>
  );
}
