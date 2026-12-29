"use client";

import { Button } from "@heroui/react";
import {
  AltArrowLeft,
  AltArrowRight,
} from "@solar-icons/react-perf/category/arrows/Linear";
import { Magnifer } from "@solar-icons/react-perf/category/search/Linear";
import { Bag } from "@solar-icons/react-perf/category/shopping/Linear";
import Fade from "embla-carousel-fade";
import useEmblaCarousel from "embla-carousel-react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";

import { formatNumber } from "@/shared/lib";
import { useAfterLoad } from "@/shared/lib/client";
import { CdnImage } from "@/shared/ui";

import type { AwaitedProduct } from "./awaited.types";

import { galleryImageLabel } from "./_gallery-label.util";

// Closed when the page opens, so it comes after the page or with the first opening.
const ProductGalleryLightbox = dynamic(
  () => import("./_gallery-lightbox.comp.client").then((module) => module.ProductGalleryLightbox),
  { ssr: false },
);

type Gallery = AwaitedProduct["gallery"];

export type ProductGalleryProps = {
  gallery: Gallery;
  title?: string;
};

export function ProductGallery({ gallery, title }: ProductGalleryProps) {
  const [viewportRef, api] = useEmblaCarousel(
    {
      direction: "rtl",
      loop: gallery.length > 1,
    },
    [Fade()],
  );
  const [selected, setSelected] = useState(0);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const afterLoad = useAfterLoad();

  const sync = useCallback(
    () => setSelected(api?.selectedScrollSnap() ?? 0),
    [api],
  );

  useEffect(() => {
    if (!api) return;
    api.on("select", sync);
    api.on("reInit", sync);

    return () => {
      api.off("select", sync);
      api.off("reInit", sync);
    };
  }, [api, sync]);

  if (gallery.length === 0) {
    return (
      <div className="bg-surface-secondary text-muted rounded-surface grid aspect-square place-items-center text-center">
        <div>
          <div className="bg-surface rounded-card mx-auto grid size-16 place-items-center">
            <Bag className="size-8 opacity-40" />
          </div>
          <p className="type-body mt-4 font-semibold">
            تصویری برای این محصول ثبت نشده است.
          </p>
        </div>
      </div>
    );
  }

  return (
    <section aria-label="گالری تصاویر محصول" className="relative">
      <p aria-live="polite" className="sr-only">
        تصویر {formatNumber(selected + 1)} از {formatNumber(gallery.length)}
      </p>

      {/* One stage for every width: a flat surface-secondary square with no edge line (spec §1.3). */}
      {/* Zoom, arrows and thumbnails all live inside it with the same 1rem inset; only their sizes */}
      {/* step up at the large breakpoint. The desktop composition is the reference. */}
      <div className="bg-surface-secondary group rounded-surface relative aspect-square overflow-hidden">
        <div ref={viewportRef} className="size-full overflow-hidden">
          <div className="flex size-full touch-pan-y">
            {gallery.map((image, index) => (
              <div
                key={String(image.id)}
                aria-label={galleryImageLabel(index, gallery.length)}
                aria-roledescription="اسلاید"
                role="group"
                className="relative size-full min-w-0 flex-[0_0_100%] cursor-zoom-in overflow-hidden"
                onClick={() => setIsZoomOpen(true)}
              >
                <CdnImage
                  alt={image.alt || `${title ?? "محصول"} - تصویر ${index + 1}`}
                  className="duration-slow size-full object-contain transition-transform motion-safe:group-hover:scale-105"
                  fallbackType="product"
                  fill
                  media={image}
                  preload={index === 0}
                  sizes="(min-width: 1280px) 624px, (min-width: 1024px) 50vw, 100vw"
                  variant="large"
                />
              </div>
            ))}
          </div>
        </div>

        <Button
          aria-label="بزرگ‌نمایی تصویر"
          className="bg-surface/90 text-foreground size-control-sm min-w-control-sm rounded-soft absolute end-4 top-4 backdrop-blur-md"
          isIconOnly
          onPress={() => setIsZoomOpen(true)}
          size="sm"
          variant="secondary"
        >
          <Magnifer className="size-4" />
        </Button>

        {/* Navigation Arrows; a touch visitor can also swipe the stage. The icons are mirrored under */}
        {/* RTL, so «next» on the inline end takes the right arrow to point outward. */}
        {gallery.length > 1 ? (
          <div className="pointer-events-none absolute inset-x-4 inset-y-0 flex items-center justify-between">
            <Button
              aria-label="تصویر بعد"
              className="bg-surface/90 size-control-sm min-w-control-sm rounded-soft pointer-events-auto backdrop-blur-md transition-transform active:scale-95 motion-safe:pointer-fine:hover:scale-105"
              isIconOnly
              onPress={() => api?.scrollNext()}
              variant="secondary"
            >
              <AltArrowRight className="size-5" />
            </Button>
            <Button
              aria-label="تصویر قبل"
              className="bg-surface/90 size-control-sm min-w-control-sm rounded-soft pointer-events-auto backdrop-blur-md transition-transform active:scale-95 motion-safe:pointer-fine:hover:scale-105"
              isIconOnly
              onPress={() => api?.scrollPrev()}
              variant="secondary"
            >
              <AltArrowLeft className="size-5" />
            </Button>
          </div>
        ) : null}

        {/* Thumbnail strip at the foot of the stage, so the gallery is one block at every width. Each */}
        {/* thumbnail sits on a white frame to read against the photo; flat language: the selected */}
        {/* one is at full opacity and the others are dimmed, no edge line. A long strip scrolls. */}
        {gallery.length > 1 ? (
          <div className="pointer-events-none absolute inset-x-4 bottom-4 flex justify-center">
            <div className="hide-scrollbar pointer-events-auto flex max-w-full gap-2 overflow-x-auto">
              {gallery.map((image, index) => {
                const isSelected = selected === index;

                return (
                  <Button
                    key={String(image.id)}
                    aria-current={isSelected ? "true" : undefined}
                    aria-label={galleryImageLabel(index, gallery.length)}
                    className={`bg-surface rounded-soft duration-fast ease-standard relative size-16 min-w-16 shrink-0 cursor-pointer overflow-hidden p-1 transition-opacity [--outer-padding:0.25rem] [--outer-radius:var(--radius-soft)] lg:size-20 lg:min-w-20 ${
                      isSelected
                        ? "opacity-100"
                        : "opacity-65 pointer-fine:hover:opacity-100"
                    }`}
                    onPress={() => api?.scrollTo(index)}
                    type="button"
                    isIconOnly
                    variant="ghost"
                  >
                    <span className="radius-nested relative block size-full overflow-hidden">
                      <CdnImage
                        alt={image.alt || `پیش‌نمایش تصویر ${index + 1}`}
                        className="size-full object-cover"
                        fallbackType="product"
                        fill
                        media={image}
                        sizes="80px"
                        variant="thumbnail"
                      />
                    </span>
                  </Button>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>

      {/* Lightbox / Zoom Modal */}
      {afterLoad || isZoomOpen ? (
        <ProductGalleryLightbox
          gallery={gallery}
          isOpen={isZoomOpen}
          onOpenChange={setIsZoomOpen}
          onSelect={(index) => {
            setSelected(index);
            api?.scrollTo(index);
          }}
          selected={selected}
          title={title}
        />
      ) : null}
    </section>
  );
}
