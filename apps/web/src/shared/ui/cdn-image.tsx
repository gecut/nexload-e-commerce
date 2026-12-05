"use client";

import { cn } from "@heroui/styles";
import { Restart as RestartIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { DocumentText as DocumentIcon } from "@solar-icons/react-perf/category/notes/Linear";
import { Bag as BagIcon } from "@solar-icons/react-perf/category/shopping/Linear";
import { Gallery as GalleryIcon } from "@solar-icons/react-perf/category/video/Linear";
import Image, { type ImageProps } from "next/image";
import {
  type ReactNode,
  useCallback,
  useRef,
  useState,
} from "react";
import { match } from "ts-pattern";

export type ImageVariant = "thumbnail" | "card" | "large" | "original";
export type ImageFallbackType = "product" | "article" | "brand" | "generic";

export interface MediaLike {
  alt?: string | null;
  cardUrl?: string | null;
  height?: number | null;
  id?: number | string | null;
  largeUrl?: string | null;
  thumbnailUrl?: string | null;
  url: string;
  width?: number | null;
}

export interface CdnImageProps extends Omit<ImageProps, "src" | "alt" | "unoptimized" | "priority"> {
  alt?: string;
  /** Allow clicking a retry button when loading fails */
  allowRetry?: boolean;
  /** Additional classes for the container wrapping image and skeleton */
  containerClassName?: string;
  /** Custom fallback element instead of the built-in semantic fallback */
  fallback?: ReactNode;
  /** URL to attempt loading if the primary source fails before showing fallback UI */
  fallbackSrc?: string;
  /** Semantic fallback type determining which Solar icon and styling are used */
  fallbackType?: ImageFallbackType;
  /** CMS Media entity or projection with multiple variant URLs */
  media?: MediaLike | null;
  /** Preload image ahead of time for LCP / above-the-fold media (Next.js 16 modern standard replacing deprecated priority) */
  preload?: boolean;
  /** Custom label for retry button in Persian */
  retryLabel?: string;
  /** Whether to show shimmer skeleton pulse while loading */
  showSkeleton?: boolean;
  /** Direct image source path or URL (takes precedence if provided) */
  src?: string | null;
  /** Size variant to pick from CMS media object (defaults to "card") */
  variant?: ImageVariant;
}

function resolveVariantUrl(
  media?: MediaLike | null,
  variant: ImageVariant = "card",
): string | null {
  if (!media) return null;
  if (variant === "thumbnail" && media.thumbnailUrl) return media.thumbnailUrl;
  if (variant === "card" && media.cardUrl) return media.cardUrl;
  if (variant === "large" && media.largeUrl) return media.largeUrl;

  return media.url || null;
}

export function CdnImage({
  alt,
  allowRetry = true,
  className,
  containerClassName,
  fallback,
  fallbackSrc,
  fallbackType = "generic",
  fill,
  height,
  media,
  onError,
  onLoad,
  preload = false,
  retryLabel = "تلاش مجدد",
  showSkeleton = true,
  src,
  variant = "card",
  width,
  ...props
}: CdnImageProps) {
  const resolvedSrc = src ?? resolveVariantUrl(media, variant);
  const resolvedAlt = alt || media?.alt || "";

  const [overrideSrc, setOverrideSrc] = useState<string | null>(null);
  const [failedKeys, setFailedKeys] = useState<Set<string>>(() => new Set());
  const [loadedKeys, setLoadedKeys] = useState<Set<string>>(() => new Set());
  const [retryCount, setRetryCount] = useState(0);

  const fallbackTriedRef = useRef(false);

  const activeSrc = overrideSrc ?? resolvedSrc;
  const currentKey = `${activeSrc ?? "none"}-${retryCount}`;

  const isFailed = !activeSrc || failedKeys.has(currentKey);
  const isLoaded = Boolean(activeSrc && loadedKeys.has(currentKey));
  const status: "loading" | "loaded" | "error" = isFailed
    ? "error"
    : isLoaded
      ? "loaded"
      : "loading";

  const handleLoad = useCallback(
    (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
      setLoadedKeys((prev) => new Set(prev).add(currentKey));
      onLoad?.(e);
    },
    [currentKey, onLoad],
  );

  const handleError = useCallback(
    (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
      if (fallbackSrc && !fallbackTriedRef.current) {
        fallbackTriedRef.current = true;
        setOverrideSrc(fallbackSrc);

        return;
      }
      setFailedKeys((prev) => new Set(prev).add(currentKey));
      onError?.(e);
    },
    [fallbackSrc, currentKey, onError],
  );

  const handleRetry = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    fallbackTriedRef.current = false;
    setOverrideSrc(null);
    setRetryCount((c) => c + 1);
  }, []);

  const imageRefCallback = useCallback(
    (img: HTMLImageElement | null) => {
      if (!img) return;
      if (img.complete) {
        if (img.naturalWidth > 0 && !loadedKeys.has(currentKey)) {
          setLoadedKeys((prev) => new Set(prev).add(currentKey));
        } else if (img.naturalWidth === 0 && activeSrc && !failedKeys.has(currentKey)) {
          handleError({} as React.SyntheticEvent<HTMLImageElement, Event>);
        }
      }
    },
    [activeSrc, currentKey, loadedKeys, failedKeys, handleError],
  );

  // Fallback UI rendering
  const renderFallback = () => {
    if (fallback) return fallback;

    const { Icon, label } = match(fallbackType)
      .with("product", () => ({ Icon: BagIcon, label: "بدون تصویر محصول" }))
      .with("article", () => ({ Icon: DocumentIcon, label: "بدون تصویر مقاله" }))
      .with("brand", () => ({ Icon: GalleryIcon, label: "نشان تجاری" }))
      .with("generic", () => ({ Icon: GalleryIcon, label: "تصویر در دسترس نیست" }))
      .exhaustive();

    // The arbitrary inherit radius follows the radius the caller gave the
    // image frame; no radius token can express inherit.
    return (
      <div
        aria-label={resolvedAlt || label}
        className="bg-surface-secondary/80 text-muted border-border/40 flex size-full flex-col items-center justify-center gap-1.5 rounded-[inherit] border p-1 text-center select-none overflow-hidden"
        role="img"
      >
        <div className="bg-surface/60 grid size-7 sm:size-9 place-items-center rounded-control shadow-surface shrink-0">
          <Icon className="text-muted size-3.5 sm:size-4.5" />
        </div>
        <span className="type-label opacity-70 truncate max-w-full px-1">{label}</span>
        {allowRetry && activeSrc && (
          <button
            className="hover:text-foreground text-accent relative hit-area inline-flex items-center gap-1 rounded-control px-1.5 py-0.5 type-label transition-colors focus-visible:outline-2 shrink-0"
            onClick={handleRetry}
            type="button"
          >
            <RestartIcon className="size-2.5" />
            <span>{retryLabel}</span>
          </button>
        )}
      </div>
    );
  };

  const isFill = Boolean(fill);

  return (
    <div
      aria-busy={status === "loading"}
      className={cn(
        "relative isolate overflow-hidden",
        isFill ? "size-full" : "inline-block",
        containerClassName,
      )}
      style={!isFill && width && height ? { width, height } : undefined}
    >
      {/* 1. Skeleton Shimmer Overlay. Its arbitrary inherit radius follows */}
      {/* the image frame; no radius token can express inherit. */}
      {showSkeleton && status === "loading" && (
        <div
          aria-hidden="true"
          className="bg-surface-secondary/70 absolute inset-0 z-10 motion-safe:animate-pulse rounded-[inherit]"
        />
      )}

      {/* 2. Error Fallback */}
      {status === "error" && (
        <div className="absolute inset-0 z-10">{renderFallback()}</div>
      )}

      {/* 3. Next.js Image Element */}
      {activeSrc && status !== "error" && (
        <Image
          ref={imageRefCallback}
          alt={resolvedAlt}
          className={cn(
            "transition-opacity duration-base ease-standard motion-reduce:transition-none",
            status === "loaded" ? "opacity-100" : "opacity-0",
            className,
          )}
          fill={fill}
          height={height}
          onError={handleError}
          onLoad={handleLoad}
          preload={preload}
          src={activeSrc}
          unoptimized
          width={width}
          {...props}
        />
      )}
    </div>
  );
}

export const AppImage = CdnImage;
