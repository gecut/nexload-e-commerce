import type React from "react";

import { Restart as RestartIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { DocumentText as DocumentIcon } from "@solar-icons/react-perf/category/notes/Linear";
import { Bag as BagIcon } from "@solar-icons/react-perf/category/shopping/Linear";
import { Gallery as GalleryIcon } from "@solar-icons/react-perf/category/video/Linear";
import { match } from "ts-pattern";

export type ImageFallbackType = "product" | "article" | "brand" | "generic";

export interface CdnImageFallbackProps {
  /** The image's alt text. Empty means the image is decorative. */
  alt: string;
  fallbackType: ImageFallbackType;
  onRetry?: (event: React.MouseEvent) => void;
  retryLabel: string;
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
  onRetry,
  retryLabel,
}: CdnImageFallbackProps) {
  const { Icon, label } = match(fallbackType)
    .with("product", () => ({ Icon: BagIcon, label: "بدون تصویر محصول" }))
    .with("article", () => ({ Icon: DocumentIcon, label: "بدون تصویر مقاله" }))
    .with("brand", () => ({ Icon: GalleryIcon, label: "نشان تجاری" }))
    .with("generic", () => ({ Icon: GalleryIcon, label: "تصویر در دسترس نیست" }))
    .exhaustive();

  const decorative = alt === "";

  // radius-inherit follows the radius the caller gave the image frame
  // (see globals.css). The retry button is a sibling of the `img` node:
  // children of an `img` are presentational, so a button inside it would be
  // dropped from the accessibility tree.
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
      {onRetry && (
        <button
          className="hover:text-foreground text-accent relative hit-area inline-flex items-center gap-1 rounded-control px-1.5 py-0.5 type-label transition-colors focus-visible:outline-2 shrink-0"
          onClick={onRetry}
          type="button"
        >
          <RestartIcon aria-hidden="true" className="size-2.5" />
          <span>{retryLabel}</span>
        </button>
      )}
    </div>
  );
}
