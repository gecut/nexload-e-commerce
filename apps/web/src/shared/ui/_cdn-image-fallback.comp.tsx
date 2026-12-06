import { DocumentText as DocumentIcon } from "@solar-icons/react-perf/category/notes/Linear";
import { Bag as BagIcon } from "@solar-icons/react-perf/category/shopping/Linear";
import { Gallery as GalleryIcon } from "@solar-icons/react-perf/category/video/Linear";
import { match } from "ts-pattern";

export type ImageFallbackType = "product" | "article" | "brand" | "generic";

export interface CdnImageFallbackProps {
  /** The image's alt text. Empty means the image is decorative. */
  alt: string;
  fallbackType: ImageFallbackType;
}

/**
 * The built-in placeholder shown when an image fails to load.
 *
 * A described image keeps its meaning: the placeholder is a named `img`.
 * A decorative image (empty alt) stays decorative: the placeholder has no
 * role or name and its visual text is hidden from assistive technology, so
 * it never leaks into the name of a control that contains it.
 */
export function CdnImageFallback({
  alt,
  fallbackType,
}: CdnImageFallbackProps) {
  const { Icon, label } = match(fallbackType)
    .with("product", () => ({ Icon: BagIcon, label: "بدون تصویر محصول" }))
    .with("article", () => ({ Icon: DocumentIcon, label: "بدون تصویر مقاله" }))
    .with("brand", () => ({ Icon: GalleryIcon, label: "نشان تجاری" }))
    .with("generic", () => ({ Icon: GalleryIcon, label: "تصویر در دسترس نیست" }))
    .exhaustive();

  const decorative = alt === "";

  // radius-inherit follows the radius the caller gave the image frame
  // (see globals.css).
  return (
    <div className="bg-surface-secondary/80 text-muted border-border/40 flex size-full flex-col items-center justify-center gap-1.5 radius-inherit border p-1 text-center select-none overflow-hidden">
      <div
        aria-label={decorative ? undefined : alt}
        className="flex max-w-full min-h-0 flex-col items-center gap-1.5"
        role={decorative ? undefined : "img"}
      >
        <div
          aria-hidden="true"
          className="bg-surface/60 grid size-7 sm:size-9 place-items-center rounded-control shadow-surface shrink-0"
        >
          <Icon className="text-muted size-3.5 sm:size-4.5" />
        </div>
        <span aria-hidden="true" className="type-label opacity-70 truncate max-w-full px-1">
          {label}
        </span>
      </div>
    </div>
  );
}
