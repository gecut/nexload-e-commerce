import { DocumentText } from "@solar-icons/react-perf/category/notes/Linear";
import { Bag } from "@solar-icons/react-perf/category/shopping/Linear";
import { Gallery } from "@solar-icons/react-perf/category/video/Linear";
import { match } from "ts-pattern";

import { BrandPlaceholder } from "./_brand-placeholder.comp";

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
export function CdnImageFallback({ alt, fallbackType }: CdnImageFallbackProps) {
  const { Icon, label } = match(fallbackType)
    .with("product", () => ({ Icon: Bag, label: "بدون تصویر محصول" }))
    .with("article", () => ({ Icon: DocumentText, label: "بدون تصویر مقاله" }))
    .with("brand", () => ({ Icon: Gallery, label: "نشان تجاری" }))
    .with("generic", () => ({ Icon: Gallery, label: "تصویر در دسترس نیست" }))
    .exhaustive();

  const decorative = alt === "";

  // A product or an article without a photo shows the brand, so a grid or a carousel stays whole.
  if (fallbackType === "product" || fallbackType === "article")
    return <BrandPlaceholder alt={alt} />;

  // radius-inherit follows the radius the caller gave the image frame
  // (see globals.css). Image frames are cards, so the frame publishes the card
  // radius and its p-1 padding for the nested icon well (spec §1.1 nesting rule).
  return (
    <div className="bg-surface-secondary/80 text-muted radius-inherit flex size-full flex-col items-center justify-center gap-1.5 overflow-hidden p-1 text-center select-none [--outer-padding:0.25rem] [--outer-radius:var(--radius-card)]">
      <div
        aria-label={decorative ? undefined : alt}
        className="flex min-h-0 max-w-full flex-col items-center gap-1.5"
        role={decorative ? undefined : "img"}
      >
        <div
          aria-hidden="true"
          className="bg-surface/60 radius-nested grid size-7 shrink-0 place-items-center sm:size-9"
        >
          <Icon className="text-muted size-3.5 sm:size-4.5" />
        </div>
        <span
          aria-hidden="true"
          className="type-label max-w-full truncate px-1 opacity-70"
        >
          {label}
        </span>
      </div>
    </div>
  );
}
